import {supabase} from '../../lib/supabase';
import {getCurrentUser} from '../authService';
import {loadBedCapacity,changeBedCapacity,checkBedCapacity,parseCapacity,validateCapacityChange} from './bedCapacity';
jest.mock('../../lib/supabase',()=>({supabase:{from:jest.fn(),rpc:jest.fn()}}));
jest.mock('../authService',()=>({getCurrentUser:jest.fn()}));
jest.mock('../supabaseHelpers',()=>({withAudit:(_,__,fn)=>fn()}));
const id='00000000-1111-4000-8000-000000000001';
let hospital,filters,reservations,reservationFilters,reservationCountOverride;
beforeEach(()=>{
  jest.clearAllMocks();
  hospital={id,name:'Northside',organization_id:'org',total_beds:12,available_beds:4,icu_beds_available:1,updated_at:'today'};
  filters=[];reservationFilters=[];reservationCountOverride=null;
  reservations=[
    {id:'r1',hospital_id:id,service_type:'bed',status:'accepted',bed_count:null},
    {id:'r2',hospital_id:id,service_type:'bed',status:'arrived',bed_count:'2'},
    {id:'r3',hospital_id:id,service_type:'bed',status:'pending_approval',bed_count:'5'},
    {id:'r4',hospital_id:id,service_type:'bed',status:'completed',bed_count:'5'},
    {id:'r5',hospital_id:'another-hospital',service_type:'bed',status:'accepted'},
    {id:'r6',hospital_id:id,service_type:'ambulance',status:'accepted'},
  ];
  getCurrentUser.mockResolvedValue({id:'actor',role:'org_admin',organization_id:'org'});
  supabase.from.mockImplementation(table=>{
    if(table==='emergency_requests'){
      const conditions=[];reservationFilters.push(conditions);
      let statuses=[];
      const query={select:(fields,options)=>{expect(fields).toBe('id,hospital_id,service_type,status,bed_count');expect(options).toEqual({count:'exact'});return query;},
        eq:(key,value)=>{conditions.push([key,value]);return query;},
        in:(key,values)=>{expect(key).toBe('status');statuses=values;return query;},
        limit:async()=>{const data=reservations.filter(row=>conditions.every(([k,v])=>row[k]===v)&&statuses.includes(row.status));return {data,count:reservationCountOverride??data.length,error:null};}};
      return query;
    }
    const conditions=[];filters.push(conditions);
    const query={select:()=>query,eq:(key,value)=>{conditions.push([key,value]);return query;},single:async()=>({data:conditions.every(([k,v])=>hospital[k]===v)?hospital:null,error:null})};
    return query;
  });
  supabase.rpc.mockImplementation(async(_,params)=>{
    hospital={...hospital,...params.payload,updated_at:'now'};
    return {data:{success:true,id},error:null};
  });
});
test('rejects invalid counts, no-op, and unsafe decrease',async()=>{
  const snapshot=await loadBedCapacity(id);
  ['','-1','3.1','1e3','2147483648',null].forEach(v=>expect(parseCapacity(v)).toBeNull());
  expect(parseCapacity('0')).toBe(0);
  for(const next of ['0','6','12','14.5']) {
    expect(validateCapacityChange(snapshot,next)).not.toBeNull();
    await expect(changeBedCapacity({snapshot,next})).rejects.toMatchObject({code:'invalid_capacity'});
  }
  expect(supabase.rpc).not.toHaveBeenCalled();
});
test('exact scoped preflight and write only total then read actual canonical count',async()=>{
  const snapshot=await loadBedCapacity(id);
  const result=await changeBedCapacity({snapshot,next:'15'});
  expect(filters).toEqual(Array(3).fill([['id',id],['organization_id','org']]));
  expect(reservationFilters).toEqual(Array(3).fill([['hospital_id',id],['service_type','bed']]));
  expect(supabase.rpc).toHaveBeenCalledTimes(1);
  expect(supabase.rpc).toHaveBeenCalledWith('update_hospital_by_admin',{target_hospital_id:id,payload:{total_beds:15}});
  expect(result).toMatchObject({confirmed:true,latest:{total:15,available:4,icu:1}});
});
test('stale review, wrong organization and viewer may not write',async()=>{
  const snapshot=await loadBedCapacity(id);
  hospital={...hospital,available_beds:3};
  await expect(changeBedCapacity({snapshot,next:'15'})).rejects.toMatchObject({code:'stale_capacity'});
  getCurrentUser.mockResolvedValue({id:'actor',role:'org_admin',organization_id:'other'});
  await expect(loadBedCapacity(id)).rejects.toMatchObject({code:'facility_denied'});
  getCurrentUser.mockResolvedValue({id:'actor',role:'viewer'});
  await expect(loadBedCapacity(id)).rejects.toMatchObject({code:'facility_denied'});
  expect(supabase.rpc).not.toHaveBeenCalled();
});
test('unknown data is never converted to zero',async()=>{
  hospital={...hospital,total_beds:null};
  const snapshot=await loadBedCapacity(id);
  expect(validateCapacityChange(snapshot,'15')).toMatch(/missing/);
  expect(supabase.rpc).not.toHaveBeenCalled();
});
test('ambiguous receipt recovers read-only without duplicate write',async()=>{
  const snapshot=await loadBedCapacity(id);
  supabase.rpc.mockImplementation(async(_,params)=>{
    hospital={...hospital,...params.payload};
    throw new Error('timeout');
  });
  await expect(changeBedCapacity({snapshot,next:'15'})).rejects.toMatchObject({code:'save_unconfirmed'});
  await expect(checkBedCapacity({snapshot,next:'15'})).resolves.toMatchObject({confirmed:true,latest:{total:15}});
  expect(supabase.rpc).toHaveBeenCalledTimes(1);
});
test('success receipt without exact readback cannot report success',async()=>{
  const snapshot=await loadBedCapacity(id);
  supabase.rpc.mockResolvedValue({data:{success:true,id},error:null});
  await expect(changeBedCapacity({snapshot,next:'15'})).rejects.toMatchObject({code:'save_unconfirmed'});
  await expect(checkBedCapacity({snapshot,next:'15'})).resolves.toMatchObject({confirmed:false,latest:{total:12}});
  expect(supabase.rpc).toHaveBeenCalledTimes(1);
});


test('increased capacity can be reduced back to an allowed total, after verified inventory attestation',async()=>{
  const before=await loadBedCapacity(id);
  expect(before).toMatchObject({activeCommitments:3,commitmentCount:2});
  expect(before.commitmentsKey).toBe(JSON.stringify([['r1','accepted',1],['r2','arrived',2]]));
  const increase=await changeBedCapacity({snapshot:before,next:'15'});
  expect(increase.latest.total).toBe(15);
  expect(validateCapacityChange(increase.latest,'12')).toBeNull();
  await expect(changeBedCapacity({snapshot:increase.latest,next:'12'})).rejects.toMatchObject({code:'inventory_confirmation_required'});
  const decrease=await changeBedCapacity({snapshot:increase.latest,next:'12',confirmedInventory:true});
  expect(decrease).toMatchObject({confirmed:true,latest:{total:12,available:4,icu:1,activeCommitments:3,commitmentCount:2}});
  expect(supabase.rpc).toHaveBeenCalledTimes(2);
  expect(supabase.rpc.mock.calls[1][1].payload).toEqual({total_beds:12});
});

test('allows reduction to reported availability plus active commitments, rejects below floor',async()=>{
  const snapshot=await loadBedCapacity(id);
  expect(validateCapacityChange(snapshot,'7')).toBeNull();
  expect(validateCapacityChange(snapshot,'6')).toContain('at least 7');
  await expect(changeBedCapacity({snapshot,next:'6',confirmedInventory:true})).rejects.toMatchObject({code:'invalid_capacity'});
  expect(supabase.rpc).not.toHaveBeenCalled();
});

test('missing exact count, malformed quantity and inconsistent inventory fail closed for reduction',async()=>{
  reservationCountOverride=3;
  let snap=await loadBedCapacity(id);
  expect(snap.activeCommitments).toBeNull();
  expect(validateCapacityChange(snap,'11')).toMatch(/could not be verified/);
  expect(validateCapacityChange(snap,'15')).toBeNull();
  reservationCountOverride=null;
  reservations[0].bed_count='unknown';
  snap=await loadBedCapacity(id);
  expect(snap.activeCommitments).toBeNull();
  reservations[0].bed_count='10';
  snap=await loadBedCapacity(id);
  expect(validateCapacityChange(snap,'11')).toMatch(/do not agree/);
  expect(supabase.rpc).not.toHaveBeenCalled();
});

test('a reservation changes after review even if hospital counts and commitment sum do not',async()=>{
  const snap=await loadBedCapacity(id);
  reservations[0].id='new-reservation';
  await expect(changeBedCapacity({snapshot:snap,next:'11',confirmedInventory:true})).rejects.toMatchObject({code:'stale_capacity'});
  expect(supabase.rpc).not.toHaveBeenCalled();
});

test('a post-write changed inventory that would invalidate the floor is not confirmed or retried',async()=>{
  const snap=await loadBedCapacity(id);
  supabase.rpc.mockImplementation(async(_,params)=>{
    hospital={...hospital,...params.payload};
    reservations[0].bed_count='5';
    return {data:{success:true,id},error:null};
  });
  await expect(changeBedCapacity({snapshot:snap,next:'8',confirmedInventory:true})).rejects.toMatchObject({code:'save_unconfirmed'});
  await expect(checkBedCapacity({snapshot:snap,next:'8'})).resolves.toMatchObject({confirmed:false,latest:{total:8,activeCommitments:7}});
  expect(supabase.rpc).toHaveBeenCalledTimes(1);
});
