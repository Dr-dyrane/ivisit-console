// Synthetic-only projection of the canonical get_ambulance_dispatch_readiness
// receiver. Independent predicates must remain independent: a staffed offline
// unit can have a valid responder but still cannot be dispatched.
const tier = value => {
  const key = String(value ?? '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g,'');
  if (/(^|_)(critical|icu|cct|intensive)(_|$)/.test(key)) return 'critical';
  if (/(^|_)(advanced|als|cardiac)(_|$)/.test(key)) return 'advanced';
  if (/(^|_)(ambulance|basic|standard|bls)(_|$)/.test(key)) return 'basic';
  return key;
};
export const eligibleDemoDriver = (driver, orgId) =>
  driver?.role === 'provider' && driver.provider_type === 'driver' &&
  ['complete', 'skipped'].includes(driver.onboarding_status) && driver.organization_id === orgId;
export function evaluateDemoFleetReadiness(world, unit, requestId = null, now = Date.now()) {
  const station=world.hospitals.find(h=>h.id===unit.hospital_id);
  const orgId=unit.organization_id||station?.organization_id||null;
  const organization=world.organizations.find(o=>o.id===orgId);
  const driver=world.profiles.find(p=>p.id===unit.profile_id);
  const staffing=world.ambulance_staff_assignments.find(s=>s.ambulance_id===unit.id&&s.responder_id===unit.profile_id&&s.status==='active'&&Date.parse(s.starts_at)<=now&&(!s.ends_at||Date.parse(s.ends_at)>now));
  const request=requestId?world.emergency_requests.find(r=>r.id===requestId):null;
  const destination=request?world.hospitals.find(h=>h.id===request.hospital_id):null;
  const requestMatch=Boolean(requestId&&unit.current_call===requestId);
  const staffed=Boolean(unit.profile_id&&staffing);
  const flags={
    status_ready:!unit.retired_at&&(unit.status==='available'||requestMatch&&['dispatched','on_trip'].includes(unit.status)),
    staffed,
    responder_eligible:staffed&&eligibleDemoDriver(driver,orgId),
    organization_ready:organization?.is_active===true&&organization.verification_status==='verified',
    facility_ready:((!unit.hospital_id&&organization?.type==='ambulance_service')||station?.dispatch_eligible===true)&&(!requestId||destination?.dispatch_eligible===true),
    organization_match:!requestId||Boolean(request&&orgId&&(request.dispatch_organization_id||destination?.organization_id)===orgId),
    located:Boolean(unit.location),
    telemetry_fresh:Boolean(unit.location_received_at&&Date.parse(unit.telemetry_lease_expires_at)>now),
    type_supported:!requestId||Boolean(request?.service_type==='ambulance'&&tier(unit.type)&&(!request.ambulance_type||request.ambulance_type.toLowerCase()==='ambulance'||tier(request.ambulance_type)===tier(unit.type))),
    no_conflicting_call:!unit.current_call||requestMatch,
  };
  const reasons=Object.entries({status_ready:'status_not_available',staffed:'responder_not_linked',responder_eligible:'responder_not_eligible',organization_ready:'organization_not_ready',facility_ready:'facility_not_dispatch_eligible',organization_match:'organization_mismatch',located:'location_missing',telemetry_fresh:'telemetry_stale',type_supported:'type_not_supported',no_conflicting_call:'conflicting_call'}).filter(([flag])=>!flags[flag]).map(([,reason])=>reason);
  return {ready:Object.values(flags).every(Boolean),ambulance_id:unit.id,request_id:requestId,responder_id:unit.profile_id||null,organization_id:orgId,...flags,location_received_at:unit.location_received_at||null,telemetry_lease_expires_at:unit.telemetry_lease_expires_at||null,reasons};
}
// Only the two deliberate online seed responders emit synthetic heartbeats.
// A newly assigned driver never inherits an old driver's synthetic location;
// offline/unavailable/retired records do not gain readiness from this helper.
export function tickDemoFleetTelemetry(world, seedDrivers, now = Date.now()) {
  for(const unit of world.ambulances){
    const seedDriver=seedDrivers[unit.id];
    if(!seedDriver||unit.profile_id!==seedDriver||unit.retired_at||!['available','dispatched','on_trip'].includes(unit.status))continue;
    const driver=world.profiles.find(p=>p.id===seedDriver&&p.role==='provider'&&p.provider_type==='driver');
    const active=world.ambulance_staff_assignments.some(s=>s.ambulance_id===unit.id&&s.responder_id===seedDriver&&s.status==='active');
    if(!driver||!active||!Number.isFinite(unit.longitude)||!Number.isFinite(unit.latitude))continue;
    unit.location={type:'Point',coordinates:[unit.longitude,unit.latitude]};
    unit.location_received_at=new Date(now).toISOString();
    unit.telemetry_lease_expires_at=new Date(now+45000).toISOString();
  }
}
