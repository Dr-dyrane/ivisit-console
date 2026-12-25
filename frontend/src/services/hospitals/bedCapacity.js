import { supabase } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
import { withAudit } from '../supabaseHelpers';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_COUNT = 2147483647;
// Mirrors update_resource_availability in the authoritative app's
// 20260219000900_automations.sql. Pending approval is not yet allocated;
// completed/cancelled release capacity. Each active request reserves one
// according to the trigger, even when the optional text bed_count is absent.
const ACTIVE_BED_STATES = ['in_progress','accepted','arrived'];
const MAX_RESERVATION_ROWS = 1000;
const fail = (code, message) => Object.assign(new Error(message), {code});

export const parseCapacity = value => {
  const str = String(value ?? '').trim();
  if (!/^\d{1,10}$/.test(str)) return null;
  const count = Number(str);
  return Number.isSafeInteger(count) && count <= MAX_COUNT ? count : null;
};

export const canConfigureBedCapacity = role => ['admin', 'org_admin'].includes(role);

const known = value => typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_COUNT;

export function validateCapacityChange(snapshot, next) {
  if (!snapshot || !known(snapshot.total) || !known(snapshot.available) || !known(snapshot.icu) ||
      snapshot.total < snapshot.available || snapshot.available < snapshot.icu) {
    return 'The current counts are missing or inconsistent. Check the inventory before changing capacity.';
  }
  const count = parseCapacity(next);
  if (count === null) return 'Enter a whole number of zero or more.';
  if (count === snapshot.total) return 'Enter a different total.';
  if (count < snapshot.total) {
    if (!known(snapshot.activeCommitments) || !Number.isInteger(snapshot.commitmentCount) ||
        typeof snapshot.commitmentsKey !== 'string') {
      return 'Active bed commitments could not be verified. Reload before reducing capacity.';
    }
    const minimum = snapshot.available + snapshot.activeCommitments;
    if (minimum > snapshot.total) return 'Current availability and bed commitments do not agree. Reconcile inventory before reducing capacity.';
    if (count < minimum) return `The total must be at least ${minimum} to keep reported available beds and active commitments intact.`;
  }
  return null;
}

// No patient details are needed here. Requiring exact count prevents a
// paginated/truncated response from silently undercounting commitments.
const unavailableCommitments = {activeCommitments:null,commitmentCount:null,commitmentsKey:null};
async function readActiveCommitments(hospitalId) {
  try {
    const {data,count,error} = await supabase.from('emergency_requests')
      .select('id,hospital_id,service_type,status,bed_count',{count:'exact'})
      .eq('hospital_id',hospitalId).eq('service_type','bed')
      .in('status',ACTIVE_BED_STATES).limit(MAX_RESERVATION_ROWS);
    if (error || !Array.isArray(data) || !Number.isInteger(count) || count!==data.length) return unavailableCommitments;
    const seen = new Set(), rows = [];
    let activeCommitments=0;
    for (const row of data) {
      if (!row.id || seen.has(row.id) || row.hospital_id!==hospitalId || row.service_type!=='bed' ||
          !ACTIVE_BED_STATES.includes(row.status)) return unavailableCommitments;
      seen.add(row.id);
      // A blank bed_count has no reported quantity; count the actual
      // one-bed debit per active request. An explicitly larger valid request
      // is conservatively protected, not assumed to be a one-bed request.
      const supplied = row.bed_count===null || row.bed_count===undefined || String(row.bed_count).trim()==='' ? 1 : parseCapacity(row.bed_count);
      if (!known(supplied) || supplied<1) return unavailableCommitments;
      activeCommitments+=supplied;
      rows.push([row.id,row.status,supplied]);
    }
    if (!known(activeCommitments)) return unavailableCommitments;
    rows.sort((a,b)=>a[0].localeCompare(b[0]));
    return {activeCommitments,commitmentCount:count,commitmentsKey:JSON.stringify(rows)};
  } catch (_) { return unavailableCommitments; }
}

// Source: update_hospital_by_admin (20260219010000_core_rpcs.sql), and
// normalize_hospital_bed_state (20260219000200_org_structure.sql).
// Only total_beds is sent. The trigger recomputes the existing projection;
// availability and ICU counts are NOT supplied by this console command.
export async function loadBedCapacity(hospitalId) {
  if (!UUID.test(hospitalId || '')) throw fail('facility_required','Select a hospital first.');
  const actor = await getCurrentUser({force:true,quiet:true});
  if (!actor?.id || !canConfigureBedCapacity(actor.role) ||
      (actor.role==='org_admin' && !actor.organization_id)) {
    throw fail('facility_denied','You do not have permission to configure this hospital.');
  }
  let query = supabase.from('hospitals').select('id,name,organization_id,total_beds,available_beds,icu_beds_available,updated_at').eq('id',hospitalId);
  if (actor.role==='org_admin') query = query.eq('organization_id',actor.organization_id);
  const {data,error} = await query.single();
  if (error || !data || data.id!==hospitalId ||
      (actor.role==='org_admin' && data.organization_id!==actor.organization_id)) {
    throw fail('facility_denied','The hospital could not be verified.');
  }
  const commitments=await readActiveCommitments(hospitalId);
  return {hospitalId:data.id, name:data.name, organizationId:data.organization_id ?? null,
    ...commitments,
    actorId:actor.id, role:actor.role, total:data.total_beds, available:data.available_beds,
    icu:data.icu_beds_available, updatedAt:data.updated_at ?? null};
}

const identityMatches = (a,b) => ['hospitalId','organizationId','actorId','role'].every(key => a[key]===b[key]);
const sameReview = (a,b,decrease) => identityMatches(a,b) &&
  ['total','available','icu','updatedAt'].every(key => a[key]===b[key]) &&
  (!decrease || ['activeCommitments','commitmentCount','commitmentsKey'].every(key=>a[key]===b[key]));

export async function checkBedCapacity({snapshot, next}) {
  const latest = await loadBedCapacity(snapshot.hospitalId);
  if (!identityMatches(snapshot,latest)) throw fail('facility_changed','The hospital or your permissions changed.');
  const requested=parseCapacity(next);
  const decrease=requested<snapshot.total;
  const coherent=known(latest.total) && known(latest.available) && known(latest.icu) &&
    latest.total>=latest.available && latest.available>=latest.icu;
  const safeReadback=!decrease || (known(latest.activeCommitments) &&
    latest.total>=latest.available+latest.activeCommitments);
  return {confirmed:latest.total===requested && coherent && safeReadback && !validateCapacityChange(snapshot,next), latest};
}

export async function changeBedCapacity({snapshot,next,confirmedInventory=false}) {
  const problem = validateCapacityChange(snapshot,next);
  if (problem) throw fail('invalid_capacity',problem);
  const requested=parseCapacity(next);
  const decrease=requested<snapshot.total;
  if (decrease && confirmedInventory!==true) throw fail('inventory_confirmation_required','Confirm that no occupied, reserved or committed bed is removed before reducing capacity.');
  let fresh;
  try { fresh = await loadBedCapacity(snapshot.hospitalId); }
  catch (_) { throw fail('stale_capacity','Current hospital counts could not be verified. Reload before saving.'); }
  if (!sameReview(snapshot,fresh,decrease) || validateCapacityChange(fresh,next)) {
    throw fail('stale_capacity','The hospital counts or active commitments changed. Reload and review the latest inventory.');
  }
  // No CAS exists in this receiver. The preflight detects changes already
  // observed, not an atomic guard against a second concurrent administrator.
  // Never submit absolute availability while emergency requests can reserve it.
  try {
    const latest = await withAudit('hospital.update','hospital',async()=>{
      const {data,error} = await supabase.rpc('update_hospital_by_admin',{
        target_hospital_id:snapshot.hospitalId, payload:{total_beds:requested},
      });
      if (error || data?.success!==true || data?.id!==snapshot.hospitalId) throw fail('unknown_receipt','Save was not confirmed.');
      const verified = await checkBedCapacity({snapshot,next:requested});
      if (!verified.confirmed) throw fail('unknown_receipt','Saved capacity could not be confirmed.');
      return {...verified.latest,id:snapshot.hospitalId};
    },{hospital_id:snapshot.hospitalId,fields:['total_beds'],
      ...(decrease?{inventory_confirmed:true,previous_total:snapshot.total,requested_total:requested,
        reported_available:snapshot.available,active_commitments:snapshot.activeCommitments}:{}),
    });
    return {confirmed:true,latest};
  } catch (_) {
    // A timeout/rejected/mismatched response can conceal a committed write.
    // Never retry a write automatically. Only read back on explicit request.
    throw fail('save_unconfirmed','The save could not be confirmed. Check the current capacity before making another change.');
  }
}
