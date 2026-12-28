// The existing unique (organization_id, facility_id) receiver is the only
// authority for pending additional claims. Do not expose general record upload.
const statuses = new Set(['pending','changes_requested']);
export const evidenceKinds = Object.freeze({registration:'Registration',license:'Licence',identity:'Identity',other:'Other'});
const fields = 'id,organization_id,facility_id,status,additional_facility_claim,review_note,updated_at';
export const isActiveAdditionalClaim = (row, orgId, facilityId) => Boolean(
 row?.id && row.organization_id===orgId && row.facility_id===facilityId &&
 row.additional_facility_claim===true && statuses.has(row.status)
);
export async function enrichClaimCandidates(client, orgId, rows) {
 const ids=rows.filter(r=>r.action==='claim').map(r=>r.id);
 if(!ids.length)return rows;
 const {data,error}=await client.from('organization_facility_claims').select(fields).eq('organization_id',orgId).in('facility_id',ids);
 if(error||!Array.isArray(data)||data.some(r=>r.organization_id!==orgId||!ids.includes(r.facility_id)))throw Error('Claim details could not load.');
 return rows.map(candidate=>{
  const row={...candidate};delete row.additionalClaim;
  if(row.action!=='claim')return row;
  const claims=data.filter(c=>c.facility_id===row.id);
  if(!claims.length)return row;
  if(claims.length!==1||!isActiveAdditionalClaim(claims[0],orgId,row.id))return {...row,action:'unavailable'};
  return {...row,additionalClaim:claims[0]};
 });
}
export async function ensureCurrentAdditionalClaim(client,orgId,candidate) {
 const rows=await enrichClaimCandidates(client,orgId,[candidate]);
 const current=rows[0]?.additionalClaim, prior=candidate.additionalClaim;
 if(rows[0]?.action!=='claim'||Boolean(current)!==Boolean(prior)||
  (prior&&(!isActiveAdditionalClaim(current,orgId,candidate.id)||current.id!==prior.id||current.status!==prior.status||
    current.updated_at!==prior.updated_at||current.review_note!==prior.review_note)))throw Error('Claim changed. Search again before submitting.');
}
export const isExactClaimReceipt = (data, candidate) => {
 if(!data?.facilityId)return false;
 if(data.outcome==='existing')return !candidate?.additionalClaim&&(!candidate||data.facilityId===candidate.id);
 if(!candidate)return data.outcome==='verification_pending'&&data.verificationStatus==='pending'&&data.claimId==null&&data.claimStatus==null;
 return candidate.action==='claim'&&data.outcome==='claim_review'&&data.facilityId===candidate.id&&Boolean(data.claimId)&&data.claimStatus==='pending'&&(!candidate.additionalClaim||data.claimId===candidate.additionalClaim.id);
};
export async function confirmClaimEvidence(client,orgId,actorId,candidate,storagePath) {
 if(!candidate?.additionalClaim)return;
 let response;try{response=await client.from('organization_verification_documents')
   .select('id,organization_id,facility_id,facility_claim_id,uploaded_by,storage_path')
   .eq('organization_id',orgId).eq('facility_id',candidate.id)
   .eq('facility_claim_id',candidate.additionalClaim.id).eq('storage_path',storagePath);}catch{response={error:true};}
 const {data,error}=response||{error:true};
 if(error||!Array.isArray(data)||data.length!==1||!data[0].id||data[0].organization_id!==orgId||
  data[0].facility_id!==candidate.id||data[0].facility_claim_id!==candidate.additionalClaim.id||
  data[0].uploaded_by!==actorId||data[0].storage_path!==storagePath)
  throw Object.assign(Error('Submission could not be confirmed. Check the claim before trying again.'),{code:'SUBMISSION_UNCERTAIN'});
}

// Receiver-confirmed exact evidence for new registration and first claim too.
export async function confirmHospitalSubmissionEvidence(client,orgId,actorId,receipt,storagePath){
 if(receipt.outcome==='existing')return;
 if(receipt.outcome==='claim_review')return confirmClaimEvidence(client,orgId,actorId,{id:receipt.facilityId,additionalClaim:{id:receipt.claimId}},storagePath);
 let response;try{response=await client.from('organization_verification_documents')
   .select('id,organization_id,facility_id,facility_claim_id,uploaded_by,storage_path')
   .eq('organization_id',orgId).eq('facility_id',receipt.facilityId).eq('storage_path',storagePath);}catch{response={error:true};}
 const {data,error}=response||{error:true};
 if(error||!Array.isArray(data)||data.length!==1||!data[0].id||data[0].organization_id!==orgId||data[0].facility_id!==receipt.facilityId||data[0].facility_claim_id!==null||data[0].uploaded_by!==actorId||data[0].storage_path!==storagePath)throw Object.assign(Error('Submission could not be confirmed. Check the hospital before trying again.'),{code:'SUBMISSION_UNCERTAIN'});
}
