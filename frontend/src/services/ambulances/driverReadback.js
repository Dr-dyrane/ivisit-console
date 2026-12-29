import { demoPreviewEnabled, supabase } from '../../lib/supabase';
import { isValidUUID } from '../../lib/utils';
import { driverManagementService } from '../driverManagementService';

const uuid = value => typeof value === 'string' && isValidUUID(value);
const tripStatus = status => status === 'accepted' || status === 'arrived';
const success = result => result?.status === 200 && result.error === null && Array.isArray(result.data);

// A valid batch can contain other drivers. An unreadable or ambiguous batch
// cannot be used to infer that a particular profile was omitted.
export function confirmedDriverBatch(result, requested) {
  if (!requested.length || !success(result)) return false;
  const remaining = new Set(requested);
  return result.data.every(row => uuid(row?.id) && remaining.delete(row.id) &&
    ['full_name','first_name','last_name','email','phone'].every(field =>
      row[field] === null || typeof row[field] === 'string'));
}

export function driverReadbackKey(unit, actor) {
  if (demoPreviewEnabled !== false || !unit || actor?.role !== 'org_admin' ||
      ('is_active' in actor && actor.is_active !== true) || actor.staff_departed_at != null ||
      ![actor.id,actor.organization_id,unit.id,unit.profile_id,unit.hospital_id].every(uuid) ||
      actor.id === unit.profile_id || unit.organization_id !== actor.organization_id ||
      !Array.isArray(actor.hospital_ids) || actor.hospital_ids.filter(id => id === unit.hospital_id).length !== 1 ||
      unit.retired_at !== null || typeof unit.updated_at !== 'string' || !Number.isFinite(Date.parse(unit.updated_at))) return null;
  const idle = unit.current_call === null && ['available','maintenance','offline'].includes(unit.status);
  if (!idle && !(unit.status === 'on_trip' && uuid(unit.current_call))) return null;
  return JSON.stringify([actor.id,unit.organization_id,unit.hospital_id,unit.id,
    unit.profile_id,unit.status,unit.current_call,unit.updated_at]);
}

export function openDriverKey(unit, actor, rows, calls) {
  const key = driverReadbackKey(unit,actor);
  if (!key || rows.filter(row => row.id === unit.id || row.profile_id === unit.profile_id ||
      (unit.current_call && row.current_call === unit.current_call)).length !== 1) return null;
  if (unit.current_call === null) return key;
  if (!success(calls)) return null;
  const matches = calls.data.filter(row => row?.id === unit.current_call);
  return matches.length === 1 && tripStatus(matches[0].status) ? key : null;
}

// Availability governs selection. The scoped roster still returns a staffed
// driver on a call, with that precise request ID and is_available = false.
export async function readRosterDriver(unit, actor, current) {
  if (!current() || !driverReadbackKey(unit,actor)) return null;
  const rows = await driverManagementService.getEligibleResponders(actor.organization_id);
  if (!current() || !Array.isArray(rows)) return null;
  const matches = rows.filter(row => row?.responder_id === unit.profile_id || row?.linked_ambulance_id === unit.id ||
    (unit.current_call && row?.active_request_id === unit.current_call));
  if (matches.length !== 1) return null;
  const driver = matches[0];
  if (driver.responder_id !== unit.profile_id || driver.linked_ambulance_id !== unit.id ||
      ('organization_id' in driver && driver.organization_id !== unit.organization_id) ||
      driver.provider_type !== 'driver' || driver.active_request_id !== unit.current_call ||
      driver.is_available !== (unit.current_call === null) || typeof driver.full_name !== 'string') return null;
  const name = driver.full_name.trim();
  return name && !isValidUUID(name) ? name : null;
}

// The exact current assignment FK distinguishes an accepted trip from an
// unanswered offer or a historical assignment on the same request.
export async function matchesCurrentTrip(unit, actor, status) {
  if (!driverReadbackKey(unit,actor)) return false;
  if (unit.current_call === null) return status === null;
  if (!tripStatus(status)) return false;
  const {data:request,error,status:httpStatus} = await supabase.from('emergency_requests')
    .select('id,service_type,status,dispatch_organization_id,ambulance_id,responder_id,current_responder_assignment_id,' +
      'assignment:emergency_responder_assignments!emergency_requests_current_responder_assignment_fkey(' +
      'id,emergency_request_id,organization_id,ambulance_id,responder_id,status,ended_at,completed_at)')
    .eq('id',unit.current_call).eq('dispatch_organization_id',actor.organization_id)
    .eq('ambulance_id',unit.id).eq('responder_id',unit.profile_id).maybeSingle();
  const assignment = request?.assignment;
  return httpStatus === 200 && error === null && request?.id === unit.current_call && request.service_type === 'ambulance' &&
    request.dispatch_organization_id === unit.organization_id && request.ambulance_id === unit.id &&
    request.responder_id === unit.profile_id && request.status === status &&
    uuid(request.current_responder_assignment_id) && assignment?.id === request.current_responder_assignment_id &&
    assignment.emergency_request_id === request.id && assignment.organization_id === unit.organization_id &&
    assignment.ambulance_id === unit.id && assignment.responder_id === unit.profile_id &&
    assignment.status === status && assignment.ended_at === null && assignment.completed_at === null;
}
