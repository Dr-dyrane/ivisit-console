import {readinessActor,readTodayStaffing} from './useTodayReadiness';
import {getTodayRecommendationPresentation} from './todayRecommendationPresentation';
const id='90000000-1111-4000-8000-000000000001',org='90000000-1111-4000-8000-000000000002';
const profile={id,role:'org_admin',organization_id:org,is_active:true};
const row={id,organization_id:org,hospital_id:null,retired_at:null,current_call:null,profile_id:null,status:'available'};
const check={ambulance_id:id,request_id:null,organization_id:org,responder_id:null,ready:false,status_ready:true,staffed:false,responder_eligible:false,organization_ready:true,facility_ready:true,organization_match:true,located:true,telemetry_fresh:false,type_supported:true,no_conflicting_call:true,reasons:['responder_not_linked']};
const fixture=()=>({list:jest.fn(async()=>[row]),read:jest.fn(async()=>({record:row,station:null})),staffing:jest.fn(async()=>null),readiness:jest.fn(async()=>check)});
test('positive current unassigned vehicle with independent staffing and readiness',async()=>{
 const result=await readTodayStaffing(readinessActor(profile,true),fixture());
 expect(result.row.label).toBe('An ambulance needs a driver');
 expect(result.row.path).toBe('/ambulances');
});
test.each([{role:'viewer'},{role:'dispatcher'},{is_active:false},{organization_id:null}])('scope fails closed %j',override=>expect(readinessActor({...profile,...override},true)).toBeNull());
test('disabled scope has no actor',()=>expect(readinessActor(profile,false)).toBeNull());
test.each([{staffed:true},{responder_id:id},{organization_id:id},{status_ready:false},{facility_ready:false},{no_conflicting_call:false},{reasons:[]},{ready:true}])('rejects mismatch %j',async override=>{
 const d=fixture();d.readiness.mockResolvedValue({...check,...override});expect(await readTodayStaffing(profile,d)).toBeNull();
});
test('active row and stale read suppressed',async()=>{
 const d=fixture();d.staffing.mockResolvedValue({id});
 expect(await readTodayStaffing(profile,d)).toBeNull();
 const times=[0,16000];expect(await readTodayStaffing(profile,fixture(),()=>times.shift())).toBeNull();
});
test('recommendation owns shortcut but verified fact survives hero route',()=>{
 const readinessRecommendation={id:'ivi-staffing',path:'/ambulances'};
 const quickActions=[{id:'fleet',path:'/ambulances'},{id:'pricing',path:'/pricing'}];
 expect(getTodayRecommendationPresentation({hero:{path:'/emergencies'},quickActions,readinessRecommendation})).toMatchObject({proactive:readinessRecommendation,shortcuts:[quickActions[1]]});
 expect(getTodayRecommendationPresentation({hero:{path:'/ambulances'},quickActions,readinessRecommendation}).proactive).toEqual(readinessRecommendation);
});
