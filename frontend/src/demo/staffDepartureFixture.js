const fail = message => { throw new Error(message); };
const staffRoles = new Set(['provider', 'dispatcher', 'viewer']);
// Local synthetic counterpart: retain history and refuse an occupied identity.
export function departDemoStaff(args, actor, world, now = new Date().toISOString()) {
  const target = world.profiles.find(p => p.id === args.p_target_profile_id);
  const org = args.p_expected_organization_id;
  if (!actor?.id || !['admin', 'org_admin'].includes(actor.role) || !org ||
    (actor.role === 'org_admin' && actor.organization_id !== org) || !target ||
    target.id === actor.id || target.organization_id !== org ||
    !staffRoles.has(target.role) || target.staff_departed_at) fail('STAFF_DEPARTURE_NOT_AUTHORIZED');
  if (!args.p_expected_updated_at || target.updated_at !== args.p_expected_updated_at) fail('STAFF_DEPARTURE_REFRESH_REQUIRED');
  const doctor = (world.doctors || []).find(d => d.profile_id === target.id);
  const did = doctor?.id;
  if (doctor?.hospital_id && !world.hospitals.some(h => h.id === doctor.hospital_id && h.organization_id === org))
    fail('STAFF_DEPARTURE_FACILITY_SCOPE_MISMATCH');
  if (target.assigned_ambulance_id != null || Number(doctor?.current_patients) > 0 ||
      (world.ambulance_staff_assignments || []).some(s => s.responder_id === target.id && s.status === 'active') ||
      (world.emergency_responder_assignments || []).some(s => s.responder_id === target.id && ['offered','accepted','arrived'].includes(s.status)) ||
      (world.emergency_requests || []).some(s => (s.responder_id === target.id || (did && s.assigned_doctor_id === did)) && !['completed','cancelled'].includes(s.status)) ||
      (did && (world.emergency_doctor_assignments || []).some(s => s.doctor_id === did && ['assigned','accepted'].includes(s.status))) ||
      (did && (world.visits || []).some(s => s.doctor_id === did && ['upcoming','in_progress'].includes(s.status))) ||
      (did && (world.doctor_schedules || []).some(s => s.doctor_id === did && s.is_available === true && Date.parse(s.date) >= Date.parse(now.slice(0,10)) - 86400000)))
    fail('STAFF_DEPARTURE_RESOLVE_ACTIVE_OBLIGATIONS');
  const previousRole = target.role;
  Object.assign(target, { role:'patient', provider_type:null, organization_id:null, organization_name:null,
    assigned_ambulance_id:null, staff_departed_at:now, updated_at:now });
  if (doctor) Object.assign(doctor, { status:'off_duty', is_available:false, is_on_call:false, updated_at:now });
  (world.admin_audit_log ??= []).push({admin_id:actor.id,action:'staff_departure',details:{profile_id:target.id,organization_id:org,previous_role:previousRole,departed_at:now}});
  return { success:true, profile_id:target.id, staff_departed_at:now };
}
