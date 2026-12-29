import {supabase} from '../../lib/supabase';
import {getCurrentUser} from '../authService';
import {loadBedCapacity,changeBedCapacity} from './recoveredBedInventory';
jest.mock('../../lib/supabase',()=>({demoPreviewEnabled:false,supabase:{from:jest.fn(),rpc:jest.fn()}}));
jest.mock('../authService',()=>({getCurrentUser:jest.fn()}));
jest.mock('../supabaseHelpers',()=>({withAudit:(_,__,fn)=>fn()}));
const id='00000000-1111-4000-8000-000000000001';
const writes=()=>supabase.rpc.mock.calls.filter(([method])=>method==='update_hospital_by_admin');
let hospital,capabilities,reply;
beforeEach(()=>{
 jest.clearAllMocks();capabilities={bedCapacityReview:'bed-capacity-review-v1',initialBedInventory:'initial-bed-inventory-v1'};
 hospital={id,name:'Northside',organization_id:'org',provider_type:'hospital',provider_source:'manual_seed',total_beds:12,available_beds:4,icu_beds_available:1,updated_at:'revision',bed_availability:{standard:3,icu:1,total:12,available:4}};
 getCurrentUser.mockResolvedValue({id:'actor',role:'org_admin',organization_id:'org'});
 supabase.from.mockImplementation(table=>{const q={select:()=>q,eq:()=>q,in:()=>q,limit:async()=>({data:[],count:0,error:null}),single:async()=>({data:hospital,error:null})};return q;});
 reply=({payload})=>{
  hospital={...hospital,...Object.fromEntries(Object.entries(payload).filter(([key])=>['total_beds','available_beds','icu_beds_available'].includes(key))),updated_at:'next'};
  hospital.bed_availability={standard:hospital.available_beds-hospital.icu_beds_available,icu:hospital.icu_beds_available,total:hospital.total_beds,available:hospital.available_beds};
  return {data:{success:true,id,bedCapacityReview:capabilities.bedCapacityReview,initialBedInventory:capabilities.initialBedInventory,capacity:{...hospital}},error:null};
 };
 supabase.rpc.mockImplementation(async(method,params)=>method==='get_console_identity_projection'?{data:{capabilities},error:null}:reply(params));
});
test('active manual total writer supplies exact reviewed stamp and counts when advertised',async()=>{
 const snapshot=await loadBedCapacity(id);const res=await changeBedCapacity({snapshot,next:'15'});
 expect(res.confirmed).toBe(true);expect(writes()).toHaveLength(1);
 expect(writes()[0][1].payload).toEqual({total_beds:15,bed_capacity_review:{version:'bed-capacity-review-v1',expected_updated_at:'revision',expected_total_beds:12,expected_available_beds:4,expected_icu_beds_available:1,expected_bed_availability:{standard:3,icu:1,total:12,available:4},confirmed_inventory:false}});
});
test('capability disappears or snapshot changes: re-review, never degrade an already guarded proposal',async()=>{
 const snapshot=await loadBedCapacity(id);capabilities={};await expect(changeBedCapacity({snapshot,next:'15'})).rejects.toMatchObject({code:'stale_capacity'});expect(writes()).toHaveLength(0);
});
test('known server CAS rejection is stale; no automatic retry',async()=>{
 const snapshot=await loadBedCapacity(id);reply=()=>({error:{message:'BED_CAPACITY_REVIEW_STALE'}});
 await expect(changeBedCapacity({snapshot,next:'15'})).rejects.toMatchObject({code:'stale_capacity'});expect(writes()).toHaveLength(1);
});
test('missing or mismatched guarded receipt cannot be successful',async()=>{
 const snapshot=await loadBedCapacity(id);reply=()=>({data:{success:true,id,bedCapacityReview:'bed-capacity-review-v1'},error:null});
 await expect(changeBedCapacity({snapshot,next:'15'})).rejects.toMatchObject({code:'save_unconfirmed'});expect(writes()).toHaveLength(1);
});
test('initial manual setup may include ICU without separately enabling mature category mutation',async()=>{
 hospital={...hospital,total_beds:0,available_beds:0,icu_beds_available:0,bed_availability:{}};
 const snapshot=await loadBedCapacity(id);expect(snapshot.categoryInventorySupported).toBe(false);expect(snapshot.initialInventorySupported).toBe(true);
 const result=await changeBedCapacity({snapshot,next:'12',initialAvailable:'10',initialIcu:'2'});
 expect(result.confirmed).toBe(true);expect(result.latest).toMatchObject({total:12,available:10,icu:2,bedAvailability:{standard:8,icu:2,total:12,available:10}});
 expect(writes()[0][1].payload).toEqual({total_beds:12,available_beds:10,icu_beds_available:2,initial_bed_inventory:{version:'initial-bed-inventory-v1',expected_updated_at:'revision',expected_bed_availability:{}}});
});
test('old backend capability absent: manual initial remains disabled and legacy mature caller works',async()=>{
 capabilities={};const old=await loadBedCapacity(id);await changeBedCapacity({snapshot:old,next:'15'});expect(writes()[0][1].payload).toEqual({total_beds:15});
 hospital={...hospital,total_beds:0,available_beds:0,icu_beds_available:0,bed_availability:{}};
 const blank=await loadBedCapacity(id);await expect(changeBedCapacity({snapshot:blank,next:'12',initialAvailable:'10',initialIcu:'2'})).rejects.toMatchObject({code:'invalid_capacity'});expect(writes()).toHaveLength(1);
});
test('unavailable capability projection is not an unguarded fallback',async()=>{
 supabase.rpc.mockImplementation(async(method,params)=>method==='get_console_identity_projection'?{error:{message:'offline'}}:reply(params));
 const snap=await loadBedCapacity(id);expect(snap.capacityReviewSupported).toBeNull();
 await expect(changeBedCapacity({snapshot:snap,next:'15'})).rejects.toMatchObject({code:'invalid_capacity'});expect(writes()).toHaveLength(0);
});
