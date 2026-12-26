// Synthetic-only counterpart of console_create_emergency_request. No payment,
// allocation or dispatch is manufactured by operator request creation.
export function createDemoRequestIntent(input, actor, store, uuid = () => crypto.randomUUID(), now = () => new Date().toISOString()) {
  const request = input?.p_payload;
  if (!request || !['admin', 'org_admin'].includes(actor?.role)) throw new Error('Request creation is unavailable.');
  const patient = store.profiles.find(p => p.id === request.user_id && p.role === 'patient');
  const facility = store.hospitals.find(h => h.id === request.hospital_id);
  if (!patient || (request.hospital_id && (!facility || facility.retired_at)) || (actor.role === 'org_admin' && (!actor.organization_id || !facility || facility.organization_id !== actor.organization_id))) throw new Error('Request is outside your scope.');
  if (!['ambulance', 'bed', 'booking'].includes(request.service_type)) throw new Error('Unsupported service.');
  const point = request.patient_location;
  const lat = point?.lat, lng = point?.lng;
  if (point && (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180)) throw new Error('Invalid pickup location.');
  const timestamp = now(), id = uuid();
  const record = {
    id, display_id: `REQ-DEMO-${id.slice(0, 8).toUpperCase()}`, user_id: patient.id,
    patient_name: patient.full_name || patient.username || 'Demo patient', hospital_id: facility?.id || null,
    hospital_name: facility?.name || null, service_type: request.service_type,
    specialty: request.specialty || null, ambulance_type: request.ambulance_type || null,
    bed_number: request.bed_number || null, patient_snapshot: request.patient_snapshot || {},
    patient_location: point ? {type:'Point', coordinates:[lng,lat], address:request.patient_snapshot?.location_text || ''} : null,
    status: 'pending_approval', payment_status: 'pending', payment_id:null, total_cost: Number(request.total_cost || 0),
    created_at: timestamp, updated_at: timestamp,
  };
  const visit = {id:uuid(), request_id:id, user_id:patient.id, hospital_id:record.hospital_id, hospital_name:record.hospital_name,
    type:'emergency', status:'pending', lifecycle_state:'initiated', lifecycle_updated_at:timestamp,
    date:timestamp.slice(0,10), time:timestamp.slice(11,19), created_at:timestamp, updated_at:timestamp};
  store.emergency_requests.unshift(record); store.visits.unshift(visit);
  return {success:true,request_id:id,request:record,visit_id:visit.id,visit};
}
