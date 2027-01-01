import {supabase} from '../../lib/supabase';
import {getCurrentUser,applyAuthFilter} from '../authService';
import {driverManagementService} from '../driverManagementService';
import {getAmbulancesPageData} from './pageQueries';
import {confirmedDriverBatch,driverReadbackKey,openDriverKey,readRosterDriver,matchesCurrentTrip} from './driverReadback';

jest.mock('../../lib/supabase',()=>({demoPreviewEnabled:false,supabase:{from:jest.fn()}}));
jest.mock('../authService',()=>({getCurrentUser:jest.fn(),applyAuthFilter:jest.fn(q=>q)}));
jest.mock('../driverManagementService',()=>({driverManagementService:{getEligibleResponders:jest.fn()}}));

const id=n=>String(n).repeat(8)+'-'+String(n).repeat(4)+'-4'+String(n).repeat(3)+'-8'+String(n).repeat(3)+'-'+String(n).repeat(12);
const actor={id:id(1),role:'org_admin',is_active:true,organization_id:id(2),hospital_ids:[id(3)]};
const unit={id:id(4),organization_id:id(2),hospital_id:id(3),profile_id:id(5),status:'available',
  current_call:null,retired_at:null,updated_at:'2026-12-31T12:00:00Z'};
const trip={...unit,status:'on_trip',current_call:id(6)};
const profile={id:id(5),full_name:'Synthetic Driver',first_name:null,last_name:null,email:null,phone:null};
const envelope=(data,status=200,error=null)=>({data,status,error});
const roster={responder_id:unit.profile_id,linked_ambulance_id:unit.id,organization_id:unit.organization_id,
  provider_type:'driver',active_request_id:null,is_available:true,full_name:'Synthetic Driver'};
const assignment={id:id(7),emergency_request_id:trip.current_call,organization_id:trip.organization_id,
  ambulance_id:trip.id,responder_id:trip.profile_id,status:'accepted',ended_at:null,completed_at:null};
const call={id:trip.current_call,service_type:'ambulance',status:'accepted',dispatch_organization_id:trip.organization_id,
  ambulance_id:trip.id,responder_id:trip.profile_id,current_responder_assignment_id:assignment.id,assignment};
const builder=result=>{
  const b={};
  for(const method of ['abortSignal','eq','is','in','or','order','range','gte','lte','limit']) b[method]=jest.fn(()=>b);
  b.select=jest.fn(()=>b);
  b.maybeSingle=jest.fn().mockResolvedValue(result);
  b.then=(resolve,reject)=>Promise.resolve(result).then(resolve,reject);
  return b;
};
let errorLog;
beforeEach(()=>{
  jest.clearAllMocks();
  getCurrentUser.mockResolvedValue(actor);
  applyAuthFilter.mockImplementation(q=>q);
  errorLog=jest.spyOn(console,'error').mockImplementation(()=>{});
});
afterEach(()=>errorLog.mockRestore());

function project(rows,profiles,actorOverride=actor,calls=envelope([])){
  getCurrentUser.mockResolvedValue(actorOverride);
  let fleetReads=0;
  supabase.from.mockImplementation(table=>{
    if(table==='ambulances')return ++fleetReads===2?builder(envelope(rows)):builder({count:rows.length,error:null});
    if(table==='hospitals')return builder(envelope([{id:unit.hospital_id,name:'Synthetic Station'}]));
    if(table==='profiles')return builder(profiles);
    if(table==='emergency_requests')return builder(calls);
    throw Error('Unexpected synthetic receiver: '+table);
  });
  return getAmbulancesPageData();
}
test('page projection emits version-bound key for confirmed missing profile, not a guessed driver name',async()=>{
  const {data}=await project([unit],envelope([]));
  expect(data[0].driverNameReadback).toBe(driverReadbackKey(unit,actor));
  expect(data[0].driverNameReadback).toEqual(expect.any(String));
  expect(data[0].driver_name).toBeNull();
  expect(data[0].driver_phone).toBeNull();
  expect(driverManagementService.getEligibleResponders).not.toHaveBeenCalled();
});
test('resolved direct profile stays the ordinary read and produces no fallback',async()=>{
  const {data}=await project([unit],envelope([profile]));
  expect(data[0].driver_name).toBe('Synthetic Driver');
  expect(data[0]).not.toHaveProperty('driverNameReadback');
});
test.each([
  envelope(null,403,{message:'synthetic denied'}),
  envelope([],206),
  envelope([profile,profile]),
  envelope([{...profile,id:id(9)}]),
  envelope([{...profile,phone:17}]),
])('unconfirmed or ambiguous direct profile batch cannot open readback: %j',async profiles=>{
  expect(confirmedDriverBatch(profiles,[unit.profile_id])).toBe(false);
  const {data}=await project([unit],profiles);
  expect(data[0]).not.toHaveProperty('driverNameReadback');
});
test.each([
  {...actor,role:'admin'},
  {...actor,organization_id:id(9)},
  {...actor,staff_departed_at:'2026-12-31'},
  {...actor,is_active:false},
  {...actor,hospital_ids:[id(9)]},
])('actor must be same-org active authorized operator: %j',async denied=>{
  expect(driverReadbackKey(unit,denied)).toBeNull();
  const {data}=await project([unit],envelope([]),denied);
  expect(data[0]).not.toHaveProperty('driverNameReadback');
});
test('duplicate linked driver or retired unit is not eligible; changed identity/revision changes key',async()=>{
  const other={...unit,id:id(8)};
  const {data}=await project([unit,other],envelope([]));
  expect(data.every(row=>!row.driverNameReadback)).toBe(true);
  expect(driverReadbackKey({...unit,retired_at:'2026-12-31'},actor)).toBeNull();
  expect(driverReadbackKey({...unit,profile_id:id(8)},actor)).not.toBe(driverReadbackKey(unit,actor));
  expect(driverReadbackKey({...unit,updated_at:'2026-12-31T12:01:00Z'},actor)).not.toBe(driverReadbackKey(unit,actor));
});
test('trip projection requires exact one accepted/arrived call, not pending offer or duplicate',async()=>{
  const good=envelope([{id:trip.current_call,status:'accepted'}]);
  const {data}=await project([trip],envelope([]),actor,good);
  expect(data[0].driverNameReadback).toBe(driverReadbackKey(trip,actor));
  expect(openDriverKey(trip,actor,[trip],envelope([{id:trip.current_call,status:'offered'}]))).toBeNull();
  expect(openDriverKey(trip,actor,[trip],envelope([...good.data,...good.data]))).toBeNull();
});
test('roster returns name only from exact linked idle unit, or exact busy request with unavailable status',async()=>{
  driverManagementService.getEligibleResponders.mockResolvedValueOnce([roster])
    .mockResolvedValueOnce([{...roster,active_request_id:trip.current_call,is_available:false}]);
  expect(await readRosterDriver(unit,actor,()=>true)).toBe('Synthetic Driver');
  expect(await readRosterDriver(trip,actor,()=>true)).toBe('Synthetic Driver');
  expect(driverManagementService.getEligibleResponders).toHaveBeenCalledWith(actor.organization_id);
});
test.each([
  [{...roster,responder_id:id(8)}],
  [{...roster,linked_ambulance_id:id(8)}],
  [{...roster,organization_id:id(8)}],
  [{...roster,active_request_id:id(8)}],
  [{...roster,provider_type:'doctor'}],
  [{...roster,is_available:false}],
  [roster,roster],
].map(rows=>[rows]))('wrong or ambiguous roster denies display: %j',async rows=>{
  driverManagementService.getEligibleResponders.mockResolvedValue(rows);
  expect(await readRosterDriver(unit,actor,()=>true)).toBeNull();
});
test('stale current predicate prevents initial read or discards delayed read',async()=>{
  expect(await readRosterDriver(unit,actor,()=>false)).toBeNull();
  expect(driverManagementService.getEligibleResponders).not.toHaveBeenCalled();
  let active=true;
  driverManagementService.getEligibleResponders.mockImplementation(async()=>{active=false;return [roster];});
  expect(await readRosterDriver(unit,actor,()=>active)).toBeNull();
});
test('exact active request and assignment readback must both match linked driver, unit, and organization',async()=>{
  const query=builder(envelope(call));
  supabase.from.mockReturnValue(query);
  expect(await matchesCurrentTrip(trip,actor,'accepted')).toBe(true);
  expect(query.eq).toHaveBeenCalledWith('id',trip.current_call);
  expect(query.eq).toHaveBeenCalledWith('dispatch_organization_id',actor.organization_id);
  expect(query.eq).toHaveBeenCalledWith('ambulance_id',trip.id);
  expect(query.eq).toHaveBeenCalledWith('responder_id',trip.profile_id);
  for(const change of [{...call,assignment:{...assignment,ended_at:'2026-12-31'}},{...call,assignment:{...assignment,responder_id:id(8)}},{...call,current_responder_assignment_id:id(9)}]){
    supabase.from.mockReturnValue(builder(envelope(change)));
    expect(await matchesCurrentTrip(trip,actor,'accepted')).toBe(false);
  }
});
