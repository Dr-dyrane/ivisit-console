import {isValidUUID} from '../../lib/utils';
import {DOCUMENT_RULES,EVIDENCE_TYPES} from '../onboarding/onboardingEvidence';

export const evidenceDraftKey = target=>isValidUUID(target?.actorId)&&isValidUUID(target?.organizationId)&&(target.facilityId===null||isValidUUID(target.facilityId))
  ? ['ivisit.verification-evidence.v1',target.actorId,target.organizationId,target.facilityId||'organization'].join(':'):null;

export function validEvidenceDraft(target,batch){
  return Boolean(evidenceDraftKey(target)&&batch?.actorId===target.actorId&&batch.organizationId===target.organizationId&&batch.facilityId===target.facilityId&&
    Array.isArray(batch.documents)&&batch.documents.length>=1&&batch.documents.length<=DOCUMENT_RULES.maxDocuments&&
    new Set(batch.documents.map(doc=>doc.storagePath)).size===batch.documents.length&&batch.documents.every(doc=>
      typeof doc.storagePath==='string'&&doc.storagePath.startsWith('onboarding/'+target.actorId+'/')&&!doc.storagePath.includes('..')&&
      /\.(pdf|jpe?g|png)$/i.test(doc.storagePath)&&EVIDENCE_TYPES.some(type=>type.value===doc.documentType)&&
      typeof doc.originalName==='string'&&doc.originalName.length>0&&DOCUMENT_RULES.acceptedTypes.includes(doc.mimeType)&&Number.isInteger(doc.sizeBytes)&&doc.sizeBytes>0&&doc.sizeBytes<=DOCUMENT_RULES.maxDocumentSize));
}
export function readEvidenceDraft(storage,target){
  const key=evidenceDraftKey(target);if(!key)return null;
  const raw=storage.getItem(key);if(!raw)return null;
  const batch=JSON.parse(raw);
  if(!validEvidenceDraft(target,batch))throw new Error('Saved submission unavailable.');
  return batch;
}
export function persistEvidenceDraft(storage,target,batch){
  if(!validEvidenceDraft(target,batch))throw new Error('Submission unavailable.');
  storage.setItem(evidenceDraftKey(target),JSON.stringify(batch));
}
export function clearEvidenceDraft(storage,target){const key=evidenceDraftKey(target);if(key)storage.removeItem(key);}
