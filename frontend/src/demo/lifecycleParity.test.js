import {handleDemoRetirement as retire} from './retirementFixture';
import {handleDemoPriceRemoval as remove,resolveDemoFacilityQuote} from './pricingRemovalFixture';
import {handleDemoHospitalCreate as create} from './hospitalCreateFixture';
const org={id:'org',role:'org_admin',organization_id:'org',is_active:true};
const admin={id:'admin',role:'admin',is_active:true};
const token='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
const token2='bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
const world=()=>({organizations:[{id:'org',verification_status:'verified',is_active:true}],hospitals:[],room_pricing:[],service_pricing:[]});
const createFacility=w=>{
 const result=create('request_additional_hospital',{p_organization_id:'org',p_name:'Test clinic',p_address:'Demo Road',p_latitude:1,p_longitude:2,p_documents:[{storagePath:'onboarding/org/doc.pdf',mimeType:'application/pdf',sizeBytes:2}]},org,w,()=>Math.random().toString());
 const h=w.hospitals.find(h=>h.id===result.facilityId);
 // Verification uses the same in-memory row.
 Object.assign(h,{verified:true,verification_status:'verified'});
 return h;
};
const request=(w,h,id=token)=>retire('request_hospital_retirement_review',{hid:h.id,expected_org:'org',token:id,note:'Retire unused facility'},org,w);
const approve=(w,h,id=token)=>retire('approve_hospital_retirement_review',{hid:h.id,token:id,note:'Confirmed unused'},admin,w);
test('same world supports create, scoped request and platform retirement without deleting history',()=>{
 const w=world(),h=createFacility(w);
 expect(request(w,h).state).toBe('pending');
 expect(retire('list_hospital_retirement_reviews',{},org,w)[0].approval_available).toBe(false);
 expect(retire('list_hospital_retirement_reviews',{},admin,w)[0].approval_available).toBe(true);
 expect(()=>retire('list_hospital_retirement_reviews',{}, {...org,role:'dispatcher'},w)).toThrow();
 w.organizations.push({id:'foreign',verification_status:'verified',is_active:true});expect(retire('list_hospital_retirement_reviews',{}, {...org,organization_id:'foreign'},w)).toEqual([]);
 expect(request(w,h).state).toBe('pending');
 expect(approve(w,h)).toMatchObject({state:'retired',idempotent:false});
 expect(approve(w,h)).toMatchObject({state:'retired',idempotent:true});
 expect(h).toMatchObject({status:'offline',booking_eligible:false,dispatch_eligible:false,verified:true});
 expect(h.retired_at).toBeTruthy();expect(w.hospitals).toHaveLength(1);
 expect(w.organization_verification_documents).toHaveLength(1);
 expect(retire('list_hospital_retirement_reviews',{},admin,w)).toEqual([]);
});
test('completed clinical history, fleet and nonzero capacity block final retirement; role-specific resolution replays',()=>{
 const w=world(),h=createFacility(w);h.total_beds=1;
 w.emergency_requests=[{id:'old',hospital_id:h.id,status:'completed',payment_status:'completed'}];
 expect(request(w,h).state).toBe('pending');
 expect(approve(w,h)).toMatchObject({state:'blocked',blockers:{clinical_requests:1,unknown_or_nonzero_capacity:1}});
 expect(h.retired_at).toBeUndefined();
 const resolve=(actor,decision,id)=>retire('resolve_hospital_retirement_review',{hid:h.id,token:id,note:'Keep facility',decision},actor,w);
 expect(()=>resolve(org,'decline',token)).toThrow();
 expect(resolve(admin,'decline',token).state).toBe('declined');
 expect(resolve(admin,'decline',token).state).toBe('declined');
 expect(request(w,h,token2).state).toBe('pending');
 expect(resolve(org,'withdraw',token2).state).toBe('withdrawn');
});
test('facility removal previews positive fallback and rejects stale quotes, unauthorized roles, and obligations',()=>{
 const w=world(),h=createFacility(w),updated='2026-12-26T00:00:00Z';
 w.room_pricing=[{id:'local',hospital_id:h.id,room_type:'private',price_per_night:100,updated_at:updated,currency:'USD'},{id:'default',hospital_id:null,room_type:'private',price_per_night:50,currency:'USD'}];
 const p={p_hospital_id:h.id,p_family:'room',p_target_id:'local',p_expected_amount:100,p_expected_updated_at:updated,p_preview:true};
 const preview=remove(p,org,w);expect(preview.fallback.private.amount).toBe(50);expect(w.room_pricing).toHaveLength(2);
 expect(()=>remove(p,{...org,organization_id:'foreign'},w)).toThrow();
 expect(()=>remove({...p,p_preview:false,p_expected_fallback:{}},admin,w)).toThrow();
 w.emergency_requests=[{hospital_id:h.id,service_type:'bed',bed_type:'private',status:'accepted'}];
 expect(()=>remove(p,org,w)).toThrow();w.emergency_requests=[];
 expect(remove({...p,p_preview:false,p_expected_fallback:preview.fallback},admin,w)).toMatchObject({success:true,preview:false});
 expect(w.room_pricing).toHaveLength(1);
 expect(()=>remove(p,org,w)).toThrow();
});

test('exact platform tier outranks generic facility and room snapshot is authoritative',()=>{
 const facility={id:'h',base_price:75,bed_availability:{standard:{price:60}}};
 const rates=[{id:'local',hospital_id:'h',service_type:'ambulance',base_price:100},{id:'global',hospital_id:null,service_type:'ambulance_advanced',base_price:125}];
 expect(resolveDemoFacilityQuote(facility,false,'ambulance_advanced',rates)).toMatchObject({amount:125,source:'global_tier_pricing',row_id:'global'});
 expect(resolveDemoFacilityQuote(facility,true,'standard',[])).toMatchObject({amount:60,source:'hospital_room_snapshot',row_id:null});
});
