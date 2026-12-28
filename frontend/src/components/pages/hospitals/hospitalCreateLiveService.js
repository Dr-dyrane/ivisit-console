import { validEvidence,validCoordinates,buildHospitalCreateCommand } from './hospitalCreateModel';
import {enrichClaimCandidates,ensureCurrentAdditionalClaim,isExactClaimReceipt,confirmHospitalSubmissionEvidence,evidenceKinds} from './additionalClaimCorrection';

// Disabled unless an explicitly verified backend release enables this build flag.
// Never fall back to first-org search, direct table inserts or Demo success.
export const liveHospitalCreateEnabled = process.env.REACT_APP_HOSPITAL_CREATE_CONTRACT === 'true';
export const canLiveHospitalCreate = (enabled, profile) => Boolean(enabled && profile?.role === 'org_admin'
 && profile.id && profile.is_active !== false && profile.onboarding_status === 'complete'
 && profile.organization_id && profile.organization_scope?.state === 'ready'
 && profile.organization_scope?.organizationId === profile.organization_id
 && profile.organization_scope?.verificationStatus === 'verified');

const extension = {'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png'};
const uncertain=()=>Object.assign(Error('Submission could not be confirmed. Check the hospital claim before trying again.'),{code:'SUBMISSION_UNCERTAIN'});
const outcomes = new Set(['existing','claim_review','verification_pending']);
const confirmedFailure = /FACILITY_(?:CREATION_FORBIDDEN|UNAVAILABLE|SELECTION_REQUIRED|MANUAL_REVIEW_REQUIRED|IDENTITY_AMBIGUOUS)|APPROVED_HOSPITAL_ORGANIZATION_REQUIRED|DOCUMENT[A-Z_]+/;

export function createHospitalLiveAdapter(client,enabled=liveHospitalCreateEnabled,uuid=()=>globalThis.crypto.randomUUID()) {
 const assertActor=async profile=>{
   if(!canLiveHospitalCreate(enabled,profile))throw Error('Hospital creation is not available.');
   const {data,error}=await client.auth.getUser();
   if(error||data?.user?.id!==profile.id)throw Error('Your account changed. Sign in again.');
 };
 return {
  async search(profile,query){
   await assertActor(profile);
   const q=String(query||'').trim();if(q.length<2||q.length>80)throw Error('Enter 2 to 80 characters.');
   const {data,error}=await client.rpc('search_additional_hospital_candidates',{p_organization_id:profile.organization_id,p_query:q});
   if(error||!Array.isArray(data)||data.some(r=>!r.id||!['existing','claim','unavailable'].includes(r.action)))throw Error('Hospital search is unavailable.');
   return enrichClaimCandidates(client,profile.organization_id,data.map(({id,name,address,verified,action})=>({id,name,address,verified:verified===true,action})));
  },
  async submit(profile,{candidate,name,address,lat,lon,file,documentType='registration'},{isCurrent=()=>true}={}){
   if(!isCurrent())throw Error('Your account changed. Sign in again.');
   await assertActor(profile);
   if(!isCurrent())throw Error('Your account changed. Sign in again.');
   if(!validEvidence(file)||!Object.hasOwn(evidenceKinds,documentType))throw Error('Select a valid document.');
   if(!candidate&&(!name?.trim()||!address?.trim()||!validCoordinates(lat,lon)))throw Error('Confirm the hospital location.');
   // Revalidate the server scope before uploading; no first-org/direct-write fallback.
   const {error:scopeError}=await client.rpc('search_additional_hospital_candidates',{p_organization_id:profile.organization_id,p_query:''});
   if(scopeError)throw Error('Hospital creation is not available.');
   if(candidate&&candidate.action!=='claim')throw Error('Search for that hospital again.');
   if(candidate)await ensureCurrentAdditionalClaim(client,profile.organization_id,candidate);
   if(!isCurrent())throw Error('Your account changed. Sign in again.');
   const storagePath='onboarding/'+profile.id+'/'+uuid()+'.'+extension[file.type];
   const bucket=client.storage.from('documents');
   const {error:uploadError}=await bucket.upload(storagePath,file,{cacheControl:'3600',upsert:false});
   if(uploadError)throw Error('Document upload could not be confirmed. No registration was requested.');
   // Recheck correction state after upload too; the storage upload may have
   // taken time. No command was attempted, so this unsubmitted object is safe
   // to clean up using the existing storage policy.
   {
    try{await assertActor(profile);if(!isCurrent())throw Error('Your account changed. Sign in again.');if(candidate)await ensureCurrentAdditionalClaim(client,profile.organization_id,candidate);if(!isCurrent())throw Error('Your account changed. Sign in again.');}
    catch(e){
     const {error:cleanup}=await bucket.remove([storagePath]);
     if(cleanup)throw Error('Claim changed; unsubmitted document cleanup needs support.');
     throw e;
    }
   }
   if(!isCurrent())throw Error('Your account changed. Sign in again.');
   const command=buildHospitalCreateCommand({orgId:profile.organization_id,candidate,name,address,lat,lon,
    documents:[{storagePath,documentType,originalName:file.name,mimeType:file.type,sizeBytes:file.size}]});
   let response;try{response=await client.rpc('request_additional_hospital',command);}catch{throw uncertain();}
   const {data,error}=response;
   // A timed-out response could have committed. Do not delete its object or blindly resubmit.
   if(error){
    if(confirmedFailure.test(String(error.message||'')) && error.code==='P0001'){
     const {error:cleanup}=await bucket.remove([storagePath]);
     if(cleanup)throw Error('Submission failed and document cleanup needs support.');
     throw Error('Facility information changed. Search again before submitting.');
    }
    throw uncertain();
   }
   if(!data?.facilityId||!outcomes.has(data.outcome)||!isExactClaimReceipt(data,candidate))throw uncertain();
   if(data.outcome==='existing'){
    const {error:cleanup}=await bucket.remove([storagePath]);
    if(cleanup)throw Error('Hospital already exists; document cleanup needs support.');
   }
   await confirmHospitalSubmissionEvidence(client,profile.organization_id,profile.id,data,storagePath);
   return data;
  }
 };
}
