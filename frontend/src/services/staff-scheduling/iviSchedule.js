// Ivi's isolated synthetic schedule pathway. Canonical App-owned reads and
// upsert authority is reused through the checked entry; no model-controlled identity.
import { demoPreviewEnabled } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
import { scheduledCareRelease } from '../../config/scheduledCareRelease';
import { getScheduleFacilities, getStaffSchedules } from './reads';
import { getAvailableStaff } from './rosterReads';
import { checkScheduleConflicts } from './conflicts';
import { createStaffSchedule } from './commands';
import {
  addScheduleDateDays, getFacilityDateKey, isScheduleTimezoneConfirmed, isIdenticalScheduleConflict, validateScheduleDraft,
} from './projection';

export const canOfferIviSchedule = profile => Boolean(
  demoPreviewEnabled && scheduledCareRelease.scheduleReads && scheduledCareRelease.scheduleWrites &&
  profile?.id && (profile.role === 'admin' || (profile.role === 'org_admin' && profile.organization_id))
);
const blocked = (message) => Object.assign(new Error(message), { outcome: 'blocked' });
const uncertain = () => Object.assign(new Error('The schedule change could not be verified. Check the canonical schedule before trying again.'), { outcome: 'uncertain' });

async function assertActor(profile) {
  if (!canOfferIviSchedule(profile)) throw blocked('Schedule creation is unavailable in this role or preview.');
  const actor = await getCurrentUser({ force: true, quiet: true });
  if (!actor || actor.id !== profile.id || actor.role !== profile.role ||
      (actor.organization_id || null) !== (profile.organization_id || null) ||
      (actor.role === 'org_admin' && !Array.isArray(actor.hospital_ids))) {
    throw blocked('Your schedule access has changed. Open a new conversation.');
  }
  return actor;
}

export async function loadIviScheduleFacilities(profile) {
  await assertActor(profile);
  const rows = await getScheduleFacilities();
  const actor = await assertActor(profile);
  return rows.filter(row => actor.role === 'admin' || actor.hospital_ids.includes(row.id));
}

export async function loadIviScheduleRoster(profile, facilityId) {
  const facilities = await loadIviScheduleFacilities(profile);
  const facility = facilities.find(row => row.id === facilityId);
  if (!facility) throw blocked('That facility is outside your schedule scope.');
  if (!isScheduleTimezoneConfirmed(facility)) throw blocked('Confirm the facility timezone in Staff schedules first.');
  const rows = await getAvailableStaff(facilityId);
  const actor=await assertActor(profile);
  if(actor.role==='org_admin'&&!actor.hospital_ids.includes(facilityId))throw blocked('That facility is outside your schedule scope.');
  return { facility, roster: rows.filter(row => row.hospital_id === facilityId) };
}

export const facilityScheduleBounds = (facility, now = new Date()) => {
  if (!isScheduleTimezoneConfirmed(facility)) return {};
  const min = getFacilityDateKey(facility.timezone, now);
  return { min, max: addScheduleDateDays(min,365) };
};

const matchesDraft = (row, id, draft, timezone) => (
  row?.id === id && row.doctor_id === draft.doctor_id && row.hospital_id === draft.hospital_id &&
  row.date === draft.date && String(row.start_time).slice(0,5) === draft.start_time &&
  String(row.end_time).slice(0,5) === draft.end_time && row.shift_type === draft.shift_type &&
  row.is_available === draft.is_available && row.scheduled_timezone === timezone
);

// Called only by the explicit confirmation button, never by interpreting a
// language model result. Fresh authority, overlap checks, and readback follow.
export async function confirmIviSchedule({ profile, draft, facilitySnapshot, confirmed, now = new Date() }) {
  if (confirmed !== true) throw blocked('Review and confirm the shift first.');
  if (!draft || Object.keys(draft).sort().join(',') !== 'date,doctor_id,end_time,hospital_id,is_available,shift_type,start_time' ||
      typeof draft.is_available !== 'boolean') throw blocked('The proposed shift is invalid.');
  let fresh;
  try { fresh = await loadIviScheduleRoster(profile, draft.hospital_id); }
  catch (error) { throw blocked(error?.outcome === 'blocked' ? error.message : 'Schedule data could not be refreshed.'); }
  const { facility, roster } = fresh;
  if (facilitySnapshot?.id !== facility.id || facilitySnapshot.timezone !== facility.timezone ||
      facilitySnapshot.timezone_confirmed_at !== facility.timezone_confirmed_at) {
    throw blocked('The facility timezone changed. Reopen the draft and review it.');
  }
  const errors = validateScheduleDraft(draft, facilityScheduleBounds(facility, now));
  if (Object.keys(errors).length) throw blocked(Object.values(errors)[0]);
  if (!roster.some(row => row.doctor_id === draft.doctor_id && row.hospital_id === draft.hospital_id)) {
    throw blocked('That clinician is no longer available at this facility.');
  }
  let conflicts;
  try { conflicts = await checkScheduleConflicts(draft.doctor_id, draft.date, draft.start_time, draft.end_time, null, draft.hospital_id); }
  catch { throw blocked('Could not verify shift availability. Try again after refreshing.'); }
  if (conflicts?.has_conflicts !== false && !isIdenticalScheduleConflict(conflicts, draft)) throw blocked('This shift overlaps another schedule. Review the time.');
  const actor=await assertActor(profile);
  if(actor.role==='org_admin'&&!actor.hospital_ids.includes(draft.hospital_id))throw blocked('That facility is outside your schedule scope.');
  // Do not retry an indeterminate mutation. The canonical owner still checks
  // scope, overlap, DST, booked visits, and departure constraints on the server.
  let receipt;
  try { receipt = await createStaffSchedule(draft); }
  catch (error) {
    if (['schedule_refresh_required','schedule_conflict','authorization_denied','timezone_unconfirmed','invalid_schedule_draft',
      'invalid_schedule_boundary','invalid_local_time','non_positive_window','booked_visit_protection',
      'invalid_interval','not_found'].includes(error?.code)) throw blocked(error.message);
    throw uncertain();
  }
  const id = receipt?.id || receipt?.schedule_id;
  if (!id) throw uncertain();
  try {
    await assertActor(profile);
    const { schedules } = await getStaffSchedules({ hospital_id: draft.hospital_id, date_from: draft.date, date_to: draft.date });
    const actor=await assertActor(profile);
    if(actor.role==='org_admin'&&!actor.hospital_ids.includes(draft.hospital_id))throw uncertain();
    const row = schedules.find(item => matchesDraft(item,id,draft,facility.timezone));
    if (!row) throw uncertain();
    return { id };
  } catch { throw uncertain(); }
}
