import { demoPreviewEnabled, supabase } from '../lib/supabase';
import { getCurrentUser } from './authService';
import { openVerificationEvidence } from './verificationEvidenceReader';
import { reviewOrganizationEvidence } from './orgVerificationService';

const deny = () => new Error('Evidence review unavailable. Refresh and try again.');
async function requirePlatform(expectedActorId) {
  if (demoPreviewEnabled || !expectedActorId) throw deny();
  const actor = await getCurrentUser({force:true,quiet:true});
  const {data,error} = await supabase.auth.getSession();
  if (error || actor?.role !== 'admin' || actor.id !== expectedActorId || data?.session?.user?.id !== actor.id) throw deny();
  return actor;
}
const select = 'id,organization_id,facility_id,facility_claim_id,document_type,original_name,review_status,reviewed_at,reviewed_by,rejection_reason,created_at,organization:organizations!organization_verification_documents_organization_id_fkey(id,name),facility:hospitals!organization_verification_documents_facility_id_fkey(id,name,organization_id)';

const evidenceScopeValid = row => Boolean(row?.id && row.organization_id && row.organization?.id===row.organization_id &&
  row.facility_claim_id===null &&
  (row.facility_id===null || (row.facility?.id===row.facility_id && row.facility.organization_id===row.organization_id)));
export const evidenceQueueRecordValid = row => evidenceScopeValid(row) && row.review_status==='pending';

export async function listPendingStandaloneEvidence(expectedActorId, page=0, pageSize=12) {
  await requirePlatform(expectedActorId);
  if (!Number.isInteger(page) || page<0 || !Number.isInteger(pageSize) || pageSize<1 || pageSize>50) throw deny();
  const {data,error,count}=await supabase.from('organization_verification_documents')
    .select(select,{count:'exact'}).eq('review_status','pending').is('facility_claim_id',null)
    .order('created_at',{ascending:true}).order('id',{ascending:true}).range(page*pageSize,(page+1)*pageSize-1);
  if (error || !Array.isArray(data) || !Number.isInteger(count)) throw deny();
  await requirePlatform(expectedActorId);
  const items=data.filter(evidenceQueueRecordValid);
  return {items,total:count,unavailable:data.length-items.length,hasMore:(page+1)*pageSize<count};
}

async function resolveExactPending(actorId,expected) {
  await requirePlatform(actorId);
  if(!evidenceQueueRecordValid(expected)) throw deny();
  const {data,error}=await supabase.from('organization_verification_documents').select(select)
    .eq('id',expected.id).eq('organization_id',expected.organization_id)
    .is('facility_claim_id',null).maybeSingle();
  if(error || !evidenceQueueRecordValid(data) || data.facility_id!==expected.facility_id || data.id!==expected.id || data.organization_id!==expected.organization_id)throw deny();
  return data;
}

export async function viewPendingStandaloneEvidence(actorId, expected) {
  const row=await resolveExactPending(actorId,expected);
  return openVerificationEvidence({organizationId:row.organization_id,facilityId:row.facility_id,exactFacility:true,expectedActorId:actorId},row.id);
}

export async function decidePendingStandaloneEvidence(actorId,expected,decision,note='') {
  if(!['accept','reject','request_changes'].includes(decision) || typeof note!=='string' || note.trim().length>1000 || (decision!=='accept'&&!note.trim()))throw deny();
  await requirePlatform(actorId);
  if(!evidenceQueueRecordValid(expected)) throw deny();
  const {data:row,error}=await supabase.from('organization_verification_documents').select(select)
    .eq('id',expected.id).eq('organization_id',expected.organization_id).is('facility_claim_id',null).maybeSingle();
  if(error || !evidenceScopeValid(row) || row.id!==expected.id || row.organization_id!==expected.organization_id
    || row.facility_id!==expected.facility_id) throw deny();
  // The current row is a scope check only. The locked receiver compares the
  // ORIGINAL displayed revision; never substitute the newly read decision.
  const receipt=await reviewOrganizationEvidence(expected.id,decision,note.trim(),{actorId,document:expected});
  if(receipt.organizationId!==expected.organization_id || receipt.facilityId!==expected.facility_id || receipt.facilityClaimId!==null) throw deny();
  return receipt;
}
