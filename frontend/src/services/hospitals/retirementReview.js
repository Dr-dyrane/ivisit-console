import { demoPreviewEnabled, supabase } from '../../lib/supabase';
import { isValidUUID } from '../../lib/utils';
import { getCurrentUser } from '../authService';

// App owns the private request-only RPCs. No live activation until staged
// HTTP verification and explicit release. Demo dispatches these commands only through its synthetic transport.
export const hospitalRetirementReviewLiveEnabled =
  process.env.REACT_APP_HOSPITAL_RETIREMENT_REVIEW_ENABLED === 'true' &&
  process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO !== 'true' && !demoPreviewEnabled;
export const hospitalRetirementFinalLiveEnabled = hospitalRetirementReviewLiveEnabled &&
  process.env.REACT_APP_HOSPITAL_RETIREMENT_FINAL_ENABLED === 'true';
export const hospitalRetirementReviewEnabled = demoPreviewEnabled || hospitalRetirementReviewLiveEnabled;
export const hospitalRetirementFinalEnabled = demoPreviewEnabled || hospitalRetirementFinalLiveEnabled;
const unavailable = () => new Error('Retirement review is unavailable.');
const unconfirmed = () => new Error('Retirement review could not be confirmed. Refresh before trying again.');
const validReason = reason => typeof reason === 'string' && reason.trim().length >= 1 && reason.trim().length <= 500;
const validId = id => typeof id === 'string' && isValidUUID(id);
const validReviewer = actor => actor?.role === 'admin' || (actor?.role === 'org_admin' && validId(actor.organization_id));

// Authenticated server actor remains authoritative. Fresh role read is a
// client defense and prevents old/foreign session state being treated as current.
async function requireReviewer(expectedActorId) {
  if (!hospitalRetirementReviewEnabled) throw unavailable();
  const actor = await getCurrentUser({force:true});
  if (!validReviewer(actor) || !validId(actor.id) || actor.id !== expectedActorId) throw unavailable();
  return actor;
}
const validReview = row => row?.approval_type === 'hospital_retirement' &&
  validId(row.request_id) && validId(row.hospital_id) && validId(row.organization_id) &&
  typeof row.approval_available === 'boolean' && typeof row.ownership_changed === 'boolean' &&
  (row.facility_name === null || typeof row.facility_name === 'string') &&
  validReason(row.reason) && typeof row.requested_at === 'string' && Number.isFinite(Date.parse(row.requested_at));

export async function listHospitalRetirementReviews(actorId) {
  const actor = await requireReviewer(actorId);
  const {data,error} = await supabase.rpc('list_hospital_retirement_reviews');
  if (error || !Array.isArray(data)) throw unconfirmed();
  // A malformed or unexpected cross-scope row must not become a fake empty queue.
  const seen = new Set();
  for (const row of data) {
    if (!validReview(row) || seen.has(row.request_id) ||
        (row.approval_available && (actor.role !== 'admin' || row.ownership_changed)) ||
        (actor.role === 'org_admin' && (row.organization_id !== actor.organization_id || row.ownership_changed))) throw unconfirmed();
    seen.add(row.request_id);
  }
  // Only the documented typed queue projection may be rendered.
  return data.map(({approval_type,request_id,hospital_id,facility_name,organization_id,requested_at,reason,approval_available,ownership_changed})=>
    ({approval_type,request_id,hospital_id,facility_name,organization_id,requested_at,reason,approval_available,ownership_changed}));
}

export async function requestHospitalRetirementReview(actorId,hospital,token,reason) {
  const actor = await requireReviewer(actorId);
  if (actor.role !== 'org_admin' || hospital?.retired_at || hospital?.organization_id !== actor.organization_id ||
      !validId(hospital?.id) || !validId(token) || !validReason(reason)) throw unavailable();
  const {data,error} = await supabase.rpc('request_hospital_retirement_review',{
    hid:hospital.id, expected_org:actor.organization_id, token, note:reason.trim()
  });
  if (error || data?.approval_available !== false) throw unconfirmed();
  if (data.state === 'blocked' && data.blockers?.additional_proof_required === true) return {state:'blocked'};
  if (['pending','declined','withdrawn','retired'].includes(data.state) && data.request_id === token)
    return {state:data.state,request_id:token};
  throw unconfirmed();
}

export async function resolveHospitalRetirementReview(actorId,row,decision,reason) {
  const actor = await requireReviewer(actorId);
  const expected = actor.role === 'admin' ? 'decline' : 'withdraw';
  if (!validReview(row) || decision !== expected || !validReason(reason) ||
      (row.approval_available && (actor.role !== 'admin' || row.ownership_changed)) ||
      (actor.role === 'org_admin' && (row.organization_id !== actor.organization_id || row.ownership_changed))) throw unavailable();
  const {data,error} = await supabase.rpc('resolve_hospital_retirement_review',{
    hid:row.hospital_id, token:row.request_id, decision, note:reason.trim()
  });
  if (error || data?.request_id !== row.request_id ||
      data.state !== (decision === 'decline' ? 'declined' : 'withdrawn')) throw unconfirmed();
  return {state:data.state,request_id:row.request_id};
}

const blockerLabels = Object.freeze({
  clinical_requests:'Clinical requests', clinical_transitions:'Clinical transitions',
  visits:'Visits', fleet:'Fleet obligations', doctors:'Doctor obligations',
  payments:'Payments', insurance:'Insurance', ledger:'Ledger obligations',
  ambiguous_org_payment:'Organization payments', unresolved_claim:'Facility claims',
  unknown_or_nonzero_capacity:'Capacity', indirect_payment:'Related payments',
  indirect_ledger:'Related ledger obligations', unresolved_org_ledger:'Organization ledger',
  indirect_insurance:'Related insurance', indirect_chat:'Related conversations',
  duplicate_identity:'Duplicate facility identity',
});

export async function approveHospitalRetirementReview(actorId,row,reason) {
  if (!hospitalRetirementFinalEnabled) throw unavailable();
  const actor = await requireReviewer(actorId);
  if (actor.role !== 'admin' || !validReview(row) || row.approval_available !== true ||
      row.ownership_changed || !validReason(reason)) throw unavailable();
  // The typed queue only offers the review. The server independently re-proves
  // ownership, identity and all dependencies under its transaction lock.
  const {data,error} = await supabase.rpc('approve_hospital_retirement_review',{
    hid:row.hospital_id, token:row.request_id, note:reason.trim()
  });
  if (error || !data) throw unconfirmed();
  if (data.state === 'retired' && data.request_id === row.request_id &&
      (data.idempotent === undefined || typeof data.idempotent === 'boolean')) {
    return {state:'retired',request_id:row.request_id};
  }
  if (data.state === 'blocked' && (data.request_id === undefined || data.request_id === row.request_id) &&
      data.blockers && typeof data.blockers === 'object' && !Array.isArray(data.blockers)) {
    const entries = Object.entries(data.blockers);
    if (entries.length && entries.every(([code,count])=>/^[a-z][a-z0-9_]*$/.test(code) &&
        Number.isSafeInteger(count) && count >= 0) && entries.some(([,count])=>count > 0)) {
      return {state:'blocked', blockers:entries
        .filter(([code,count])=>count > 0 && Object.hasOwn(blockerLabels,code))
        .map(([code,count])=>({label:blockerLabels[code],count}))};
    }
  }
  throw unconfirmed();
}
