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
