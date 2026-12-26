import {retireDemoAmbulance} from './ambulanceRetirementFixture';
const actor={id:'admin',role:'org_admin',organization_id:'org'};
const before='2026-12-26T20:00:00.000Z',now='2026-12-26T22:00:00.000Z';
const world=()=>({ambulances:[{id:'unit',hospital_id:'station',organization_id:'org',profile_id:'driver',status:'available',updated_at:before}],hospitals:[{id:'station',organization_id:'org'}],organizations:[{id:'org',is_active:true,verification_status:'verified'}],profiles:[{id:'driver',organization_id:'org',assigned_ambulance_id:'unit'}],ambulance_staff_assignments:[{ambulance_id:'unit',status:'active',responder_id:'driver',organization_id:'org',starts_at:before},{ambulance_id:'unit',status:'ended',responder_id:'driver'}],emergency_requests:[{id:'history',ambulance_id:'unit',status:'completed'}],emergency_responder_assignments:[]});
const args={p_ambulance_id:'unit',p_expected_updated_at:before};
test('retirement preserves history and ends assignment, idempotently',()=>{
 const w=world();const receipt=retireDemoAmbulance(args,actor,w,now);
 expect(receipt).toMatchObject({success:true,already_retired:false,status:'offline',released_staffing_count:1});
 expect(w.ambulances[0]).toMatchObject({retired_at:now,profile_id:null,current_call:null});
 expect(w.profiles[0].assigned_ambulance_id).toBeNull();
 expect(w.ambulance_staff_assignments).toHaveLength(2);expect(w.ambulance_staff_assignments[0].status).toBe('ended');
 expect(w.emergency_requests[0].id).toBe('history');
 expect(retireDemoAmbulance(args,actor,w,now).already_retired).toBe(true);
 expect(w.admin_audit_log).toHaveLength(1);
});
test.each([['wrong scope',w=>{}, {...actor,organization_id:'elsewhere'},args],['stale',w=>{},actor,{...args,p_expected_updated_at:now}],['active run',w=>{w.ambulances[0].current_call='request'},actor,args],['unresolved offer',w=>w.emergency_responder_assignments.push({ambulance_id:'unit',status:'offered'}),actor,args]])('%s fails closed without mutations',(_,change,a,input)=>{
 const w=world();change(w);const snapshot=JSON.stringify(w);
 expect(()=>retireDemoAmbulance(input,a,w,now)).toThrow();expect(JSON.stringify(w)).toBe(snapshot);
});
