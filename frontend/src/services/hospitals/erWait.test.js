import {supabase} from '../../lib/supabase';
import {getCurrentUser} from '../authService';
import {loadERWait,changeERWait,checkERWait,parseERWait,validateERWaitChange,canEditERWait} from './erWait';
jest.mock('../../lib/supabase',()=>({supabase:{from:jest.fn(),rpc:jest.fn()}}));
jest.mock('../authService',()=>({getCurrentUser:jest.fn()}));
jest.mock('../supabaseHelpers',()=>({withAudit:(_,__,fn)=>fn()}));

const id='00000000-1111-4000-8000-000000000001';
let hospital,filters;
beforeEach(()=>{
  jest.clearAllMocks();
  hospital={id,name:'Northside',organization_id:'org',total_beds:12,available_beds:4,icu_beds_available:1,
    status:'available',emergency_wait_time_minutes:12,wait_time:'12 mins',ambulances_count:3,updated_at:'today'};
  filters=[];
  getCurrentUser.mockResolvedValue({id:'actor',role:'org_admin',organization_id:'org'});
  supabase.from.mockImplementation(table=>{
    expect(table).toBe('hospitals');
    const conditions=[];filters.push(conditions);
    const query={select:()=>query,eq:(key,value)=>{conditions.push([key,value]);return query;},
      single:async()=>({data:conditions.every(([k,v])=>hospital[k]===v)?hospital:null,error:null})};
    return query;
  });
  supabase.rpc.mockImplementation(async(_,params)=>{
    hospital={...hospital,emergency_wait_time_minutes:params.er_wait_time,wait_time:`${params.er_wait_time} mins`,updated_at:'now'};
    return {data:true,error:null};
  });
});

test('validates bounded integer minutes, no-op and unavailable inventory',async()=>{
  const snapshot=await loadERWait(id);
  for(const value of ['','-1','1.2','1e3','2147483648',null]) expect(parseERWait(value)).toBeNull();
  expect(parseERWait('0')).toBe(0);
  expect(validateERWaitChange(snapshot,'12')).toMatch(/different/);
  expect(validateERWaitChange({...snapshot,total:null},'15')).toMatch(/reconciliation/);
  expect(validateERWaitChange({...snapshot,available:0,icu:0,status:'available'},'15')).toMatch(/reconciliation/);
  expect(validateERWaitChange({...snapshot,status:'full'},'15')).toMatch(/reconciliation/);
  expect(validateERWaitChange({...snapshot,providerType:'clinic'},'15')).toMatch(/reconciliation/);
  expect(supabase.rpc).not.toHaveBeenCalled();
});

test('exact scope, unchanged null fields, strict Boolean receipt and numeric/display readback',async()=>{
  const snapshot=await loadERWait(id);
  const result=await changeERWait({snapshot,next:'0'});
  expect(filters).toEqual(Array(3).fill([['id',id],['organization_id','org']]));
  expect(supabase.rpc).toHaveBeenCalledTimes(1);
  expect(supabase.rpc).toHaveBeenCalledWith('update_hospital_availability',{
    hospital_id:id,beds_available:null,er_wait_time:0,p_status:null,ambulance_count:null,
  });
  expect(result).toMatchObject({confirmed:true,latest:{minutes:0,waitText:'0 mins',total:12,available:4,icu:1,status:'available'}});
  expect(hospital.ambulances_count).toBe(3);
});

test('allows an honest first report when no prior wait is available',async()=>{
  hospital={...hospital,emergency_wait_time_minutes:null,wait_time:null};
  const snapshot=await loadERWait(id);
  expect(snapshot.minutes).toBeNull();
  expect(validateERWaitChange(snapshot,'15')).toBeNull();
  expect(await changeERWait({snapshot,next:'15'})).toMatchObject({confirmed:true,latest:{minutes:15}});
});

test('wrong organization, viewer and dispatcher cannot write via this facility editor; platform admin is supported',async()=>{
  expect(canEditERWait('dispatcher')).toBe(false);
  getCurrentUser.mockResolvedValue({id:'actor',role:'org_admin',organization_id:'other'});
  await expect(loadERWait(id)).rejects.toMatchObject({code:'facility_denied'});
  for(const role of ['viewer','dispatcher','provider']){
    getCurrentUser.mockResolvedValue({id:'actor',role,organization_id:'org'});
    await expect(loadERWait(id)).rejects.toMatchObject({code:'facility_denied'});
  }
  expect(supabase.rpc).not.toHaveBeenCalled();
  getCurrentUser.mockResolvedValue({id:'actor',role:'admin'});
  expect(await loadERWait(id)).toMatchObject({role:'admin'});
  expect(filters.at(-1)).toEqual([['id',id]]);
});

test('stale reviewed report blocked without write',async()=>{
  const snapshot=await loadERWait(id);
  hospital={...hospital,available_beds:3};
  await expect(changeERWait({snapshot,next:'18'})).rejects.toMatchObject({code:'stale_wait'});
  expect(supabase.rpc).not.toHaveBeenCalled();
});

test('concurrent patient debit after preflight is not overwritten by wait-only RPC',async()=>{
  const snapshot=await loadERWait(id);
  supabase.rpc.mockImplementation(async(_,params)=>{
    expect(params.beds_available).toBeNull();
    hospital={...hospital,available_beds:3,emergency_wait_time_minutes:params.er_wait_time,
      wait_time:`${params.er_wait_time} mins`,updated_at:'now'};
    return {data:true,error:null};
  });
  expect(await changeERWait({snapshot,next:'18'})).toMatchObject({confirmed:true,latest:{minutes:18,available:3,icu:1}});
});

test('non-Boolean receipt or mismatched canonical readback never claims success',async()=>{
  const snapshot=await loadERWait(id);
  supabase.rpc.mockResolvedValue({data:{success:true},error:null});
  await expect(changeERWait({snapshot,next:'18'})).rejects.toMatchObject({code:'save_unconfirmed'});
  supabase.rpc.mockImplementation(async()=>{hospital={...hospital,emergency_wait_time_minutes:18,wait_time:'12 mins'};return {data:true,error:null};});
  await expect(changeERWait({snapshot,next:'18'})).rejects.toMatchObject({code:'save_unconfirmed'});
  expect(supabase.rpc).toHaveBeenCalledTimes(2);
});

test('ambiguous write recovery is read-only with no duplicate RPC',async()=>{
  const snapshot=await loadERWait(id);
  supabase.rpc.mockImplementation(async()=>{hospital={...hospital,emergency_wait_time_minutes:18,wait_time:'18 mins'};throw new Error('timeout');});
  await expect(changeERWait({snapshot,next:'18'})).rejects.toMatchObject({code:'save_unconfirmed'});
  expect(await checkERWait({snapshot,next:'18'})).toMatchObject({confirmed:true,latest:{minutes:18}});
  expect(supabase.rpc).toHaveBeenCalledTimes(1);
});
