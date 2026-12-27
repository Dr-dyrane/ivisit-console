// Same constraints as the existing provisioning RPC; no storage writes here.
export const DOCUMENT_RULES = {maxDocuments:3,maxDocumentSize:10*1024*1024,acceptedTypes:['application/pdf','image/jpeg','image/png']};
export function evidenceFileError(file) {
  if (!file || !DOCUMENT_RULES.acceptedTypes.includes(file.type)) return 'Use PDF, JPG, or PNG files.';
  if (!Number.isFinite(file.size) || file.size<1) return 'Empty files cannot be submitted.';
  if (file.size>DOCUMENT_RULES.maxDocumentSize) return 'Each file must be 10 MB or smaller.';
  if (!file.name?.trim() || [...file.name.trim()].length>180) return 'Use a file name of 180 characters or fewer.';
  return '';
}
export const evidenceValid = items => Array.isArray(items) && items.length>0 && items.length<=DOCUMENT_RULES.maxDocuments && items.every(item=>!evidenceFileError(item?.file));
export const evidenceKey = file => JSON.stringify([file.name,file.size,file.type,file.lastModified]);

// Examples orient the operator. The receiver requires 1-3 accepted files,
// not a distinct compulsory file of every category or an invented KYC policy.
export const EVIDENCE_TYPES = [
  { value: 'registration', label: 'Registration' },
  { value: 'license', label: 'License' },
  { value: 'identity', label: 'Identity' },
  { value: 'other', label: 'Other evidence' },
];
export function evidenceGuidance(data, correction=false) {
  const kind = ({hospital:'hospital',clinic:'clinic',ambulance_service:'ambulance service'})[data.organizationType] || 'organization';
  const claim = data.organizationMode === 'existing' && ['hospital','clinic'].includes(data.organizationType);
  const examples = {
    registration: data.organizationType === 'ambulance_service' ? 'Business registration for the ambulance service.' : 'Registration certificate for the organization.',
    license: data.organizationType === 'ambulance_service' ? 'Ambulance service operating license.' : `Operating license for the ${kind}.`,
    identity: 'Identity of the authorized representative.',
    other: claim ? 'Evidence that you are authorized to claim this facility.' : 'Other evidence relevant to the organization.',
  };
  return {
    title: correction ? 'Prepare your updated evidence' : claim ? 'Show your connection to this facility' : `Verify your ${kind}`,
    detail: correction ? 'Provide the evidence requested by the review team.' : claim ? 'Add supporting evidence that connects your organization to the selected listing.' : 'Add supporting evidence so our review team can verify your organization.',
    examples,
  };
}
