import {evaluateDemoFleetReadiness,tickDemoFleetTelemetry} from './fleetReadinessFixture';
const now=Date.parse('2026-12-26T22:00:00Z');
const driver={id:'d',role:'provider',provider_type:'driver',organization_id:'o',onboarding_status:'complete'};
const unit={id:'a',hospital_id:'h',organization_id:'o',profile_id:'d',status:'available',type:'BLS',latitude:6,longitude:3};
const world=()=>({ambulances:[{...unit}],hospitals:[{id:'h',organization_id:'o',dispatch_eligible:true}],organizations:[{id:'o',is_active:true,verification_status:'verified'}],profiles:[driver],ambulance_staff_assignments:[{ambulance_id:'a',responder_id:'d',status:'active',starts_at:new Date(now-1000).toISOString()}],emergency_requests:[]});
test('readiness uses real independent fixture predicates and expires with no heartbeat',()=>{
 const w=world(),a=w.ambulances[0];
 expect(evaluateDemoFleetReadiness(w,a,null,now)).toMatchObject({ready:false,staffed:true,responder_eligible:true,located:false,telemetry_fresh:false});
 tickDemoFleetTelemetry(w,{a:'d'},now);
 expect(evaluateDemoFleetReadiness(w,a,null,now)).toMatchObject({ready:true,organization_id:'o'});
 expect(evaluateDemoFleetReadiness(w,a,null,now+45001)).toMatchObject({ready:false,located:true,telemetry_fresh:false});
 a.status='offline';expect(evaluateDemoFleetReadiness(w,a,null,now)).toMatchObject({ready:false,status_ready:false,staffed:true,responder_eligible:true});
 a.status='available'; w.ambulance_staff_assignments=[];expect(evaluateDemoFleetReadiness(w,a,null,now)).toMatchObject({ready:false,staffed:false});
});
test('retired and wrong tier never qualify; synthetic heartbeats do not follow a newly assigned driver',()=>{
 const w=world(),a=w.ambulances[0];tickDemoFleetTelemetry(w,{a:'d'},now);
 w.emergency_requests.push({id:'r',hospital_id:'h',service_type:'ambulance',ambulance_type:'ALS'});
 expect(evaluateDemoFleetReadiness(w,a,'r',now)).toMatchObject({ready:false,type_supported:false});
 a.retired_at=new Date(now).toISOString();expect(evaluateDemoFleetReadiness(w,a,null,now)).toMatchObject({ready:false,status_ready:false});
 a.retired_at=null;a.profile_id='new';a.location=null;a.location_received_at=null;a.telemetry_lease_expires_at=null;
 tickDemoFleetTelemetry(w,{a:'d'},now);
 expect(evaluateDemoFleetReadiness(w,a,null,now)).toMatchObject({ready:false,located:false,staffed:false});
});
