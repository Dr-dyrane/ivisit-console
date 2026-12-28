import { departDemoStaff } from './staffDepartureFixture';
const now='2026-12-28T04:00:00Z';
const updated='2026-12-27T04:00:00Z';
const actor={id:'admin',role:'org_admin',organization_id:'org'};
const args={p_target_profile_id:'staff',p_expected_organization_id:'org',p_expected_updated_at:updated};
const world=()=>({profiles:[{id:'staff',role:'provider',organization_id:'org',provider_type:'doctor',updated_at:updated}],doctors:[{id:'doctor',profile_id:'staff',hospital_id:'hospital'}],hospitals:[{id:'hospital',organization_id:'org'}],visits:[{id:'history',doctor_id:'doctor',status:'completed'}]});
test('removes only staff access and retains history',()=>{
  const w=world();
  expect(departDemoStaff(args,actor,w,now)).toEqual({success:true,profile_id:'staff',staff_departed_at:now});
  expect(w.profiles[0]).toMatchObject({role:'patient',organization_id:null,staff_departed_at:now});
  expect(w.doctors[0]).toMatchObject({status:'off_duty',is_available:false});
  expect(w.visits).toEqual([{id:'history',doctor_id:'doctor',status:'completed'}]);
  expect(w.admin_audit_log).toHaveLength(1);
  expect(()=>departDemoStaff(args,actor,w,now)).toThrow('NOT_AUTHORIZED');
});
test.each([{...actor,organization_id:'other'},{...actor,role:'provider'},{...actor,id:'staff'}])('denies unrelated and self actor',a=>{
  const w=world();expect(()=>departDemoStaff(args,a,w,now)).toThrow('NOT_AUTHORIZED');expect(w.profiles[0].role).toBe('provider');
});
test('rejects stale identity and active obligations',()=>{
  const w=world();expect(()=>departDemoStaff({...args,p_expected_updated_at:now},actor,w,now)).toThrow('REFRESH_REQUIRED');
  w.visits.push({doctor_id:'doctor',status:'upcoming'});
  expect(()=>departDemoStaff(args,actor,w,now)).toThrow('RESOLVE_ACTIVE_OBLIGATIONS');
  expect(w.profiles[0].role).toBe('provider');
});
