import { EVIDENCE_TYPES, DOCUMENT_RULES } from '../onboarding/onboardingEvidence';
import { isValidUUID } from '../../lib/utils';

export const canSubmitScopedEvidence = ({profile,organization}) =>
  isValidUUID(profile?.id) && profile.role==='org_admin' && profile.onboarding_status==='complete' &&
  isValidUUID(profile.organization_id) && organization?.id===profile.organization_id &&
  organization.is_active===true && organization.verification_status==='verified';

export const canReviewEvidence = ({demo,profile,organization}) => demo===true && canSubmitScopedEvidence({profile,organization});

export const evidenceTargets = (organization,facility) => [
  {organizationId:organization.id,facilityId:null,label:organization.name||'Organization',kind:'Organization'},
  ...(facility?.organization_id===organization.id && isValidUUID(facility.id) &&
    !facility.retired_at && facility.verified===true && facility.verification_status==='verified'
    ? [{organizationId:organization.id,facilityId:facility.id,label:facility.name||'Facility',kind:'Facility'}]:[]),
];

export const createSampleEvidence = (type,id) => EVIDENCE_TYPES.some(item=>item.value===type) && isValidUUID(id)
  ? {id,documentType:type,originalName:'sample-'+type+'.pdf',mimeType:'application/pdf',sizeBytes:32} : null;

// Match the existing append evidence contract's target and receipt fields.
// Synthetic sample metadata only; never transfer file bytes or call a writer.
export const createSampleEvidenceReceipt = ({target,documents,actorId}) => {
  if(!target||!isValidUUID(actorId)||!isValidUUID(target.organizationId)||
    (target.facilityId!==null&&!isValidUUID(target.facilityId))||!Array.isArray(documents)||
    documents.length<1||documents.length>DOCUMENT_RULES.maxDocuments||
    new Set(documents.map(item=>item.id)).size!==documents.length||
    !documents.every(item=>createSampleEvidence(item.documentType,item.id)?.originalName===item.originalName))return null;
  return {outcome:'evidence_submitted',organizationId:target.organizationId,facilityId:target.facilityId,
    insertedCount:documents.length,simulated:true,documents:documents.map(item=>({
      storagePath:'onboarding/'+actorId+'/'+item.id+'.pdf',documentId:item.id,
      reviewStatus:'pending',originalName:item.originalName,documentType:item.documentType,
    }))};
};
