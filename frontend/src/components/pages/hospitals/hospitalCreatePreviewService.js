import { supabase, demoPreviewEnabled } from '../../../lib/supabase';
import {enrichClaimCandidates,ensureCurrentAdditionalClaim,isExactClaimReceipt,confirmHospitalSubmissionEvidence} from './additionalClaimCorrection';
import {canPreviewHospitalCreate,candidateAction} from './hospitalCreateModel';

// No live feature switch or fallback: the App command is not deployed yet.
const assertPreview = profile => {
  if (!canPreviewHospitalCreate(demoPreviewEnabled,profile)) throw Error('Hospital creation is not available.');
};
export async function previewHospitalSearch(profile, query) {
  assertPreview(profile);
  const {data,error}=await supabase.rpc('get_demo_hospital_create_candidates',{p_organization_id:profile.organization_id,p_query:query});
  if(error) throw Error('Search failed. Try again.');
  return enrichClaimCandidates(supabase,profile.organization_id,(data||[]).map(row=>({...row,action:candidateAction(row,profile.organization_id)})));
}
export async function previewHospitalSubmit(profile, command, candidate,{isCurrent=()=>true}={}) {
  assertPreview(profile);
  if(!isCurrent()||command.p_organization_id!==profile.organization_id) throw Error('Organization changed.');
  if(candidate)await ensureCurrentAdditionalClaim(supabase,profile.organization_id,candidate);
  if(!isCurrent())throw Error('Your account changed. Sign in again.');
  let response;try{response=await supabase.rpc('request_additional_hospital',command);}catch{throw Object.assign(Error('Submission could not be confirmed.'),{code:'SUBMISSION_UNCERTAIN'});}
  const {data,error}=response;
  if(error)throw Object.assign(Error('Submission could not be confirmed. Check the hospital before trying again.'),{code:'SUBMISSION_UNCERTAIN'});
  if(!isExactClaimReceipt(data,candidate))throw Object.assign(Error('Submission could not be confirmed.'),{code:'SUBMISSION_UNCERTAIN'});
  await confirmHospitalSubmissionEvidence(supabase,profile.organization_id,profile.id,data,command.p_documents[0].storagePath);
  return data;
}
