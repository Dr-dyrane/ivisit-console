import { demoPreviewEnabled, supabase } from '../../lib/supabase';
import { isValidUUID } from '../../lib/utils';
import { getCurrentUser } from '../authService';

// App owns the private request-only RPCs. No live activation until staged
// HTTP verification and explicit release. Synthetic Demo never calls them.
export const hospitalRetirementReviewLiveEnabled =
  process.env.REACT_APP_HOSPITAL_RETIREMENT_REVIEW_ENABLED === 'true' &&
  process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO !== 'true' && !demoPreviewEnabled;
const unavailable = () => new Error('Retirement review is unavailable.');
const unconfirmed = () => new Error('Retirement review could not be confirmed. Refresh before trying again.');
const validReason = reason => typeof reason === 'string' && reason.trim().length >= 1 && reason.trim().length <= 500;
const validId = id => typeof id === 'string' && isValidUUID(id);
const validReviewer = actor => actor?.role === 'admin' || (actor?.role === 'org_admin' && validId(actor.organization_id));

// Authenticated server actor remains authoritative. Fresh role read is a
// client defense and prevents old/foreign session state being treated as current.
async function requireReviewer(expectedActorId) {
  if (!hospitalRetirementReviewLiveEnabled) throw unavailable();
  const actor = await getCurrentUser({force:true});
  if (!validReviewer(actor) || !validId(actor.id) || actor.id !== expectedActorId) throw unavailable();
  return actor;
}
const validReview = row => row?.approval_type === 'hospital_retirement' &&
  validId(row.request_id) && validId(row.hospital_id) && validId(row.organization_id) &&
  row.approval_available === false && typeof row.ownership_changed === 'boolean' &&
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
        (actor.role === 'org_admin' && (row.organization_id !== actor.organization_id || row.ownership_changed))) throw unconfirmed();
    seen.add(row.request_id);
  }
  // Only the documented typed queue projection may be rendered.
  return data.map(({approval_type,request_id,hospital_id,facility_name,organization_id,requested_at,reason,approval_available,ownership_changed})=>
    ({approval_type,request_id,hospital_id,facility_name,organization_id,requested_at,reason,approval_available,ownership_changed}));
}

export async function requestHospitalRetirementReview(actorId,hospital,token,reason) {
  const actor = await requireReviewer(actorId);
  if (actor.role !== 'org_admin' || hospital?.organization_id !== actor.organization_id ||
      !validId(hospital?.id) || !validId(token) || !validReason(reason)) throw unavailable();
  const {data,error} = await supabase.rpc('request_hospital_retirement_review',{
    hid:hospital.id, expected_org:actor.organization_id, token, note:reason.trim()
  });
  if (error || data?.approval_available !== false) throw unconfirmed();
  if (data.state === 'blocked' && data.blockers?.additional_proof_required === true) return {state:'blocked'};
  if (['pending','declined','withdrawn'].includes(data.state) && data.request_id === token)
    return {state:data.state,request_id:token};
  throw unconfirmed();
}

export async function resolveHospitalRetirementReview(actorId,row,decision,reason) {
  const actor = await requireReviewer(actorId);
  const expected = actor.role === 'admin' ? 'decline' : 'withdraw';
  if (!validReview(row) || decision !== expected || !validReason(reason) ||
      (actor.role === 'org_admin' && (row.organization_id !== actor.organization_id || row.ownership_changed))) throw unavailable();
  const {data,error} = await supabase.rpc('resolve_hospital_retirement_review',{
    hid:row.hospital_id, token:row.request_id, decision, note:reason.trim()
  });
  if (error || data?.request_id !== row.request_id ||
      data.state !== (decision === 'decline' ? 'declined' : 'withdrawn')) throw unconfirmed();
  return {state:data.state,request_id:row.request_id};
}
