import { supabase, demoPreviewEnabled } from '../../../lib/supabase';
import { canPreviewHospitalCreate } from './hospitalCreateModel';

// No live feature switch or fallback: the App command is not deployed yet.
const assertPreview = profile => {
  if (!canPreviewHospitalCreate(demoPreviewEnabled,profile)) throw Error('Hospital creation is not available.');
};
export async function previewHospitalSearch(profile, query) {
  assertPreview(profile);
  const {data,error}=await supabase.rpc('get_demo_hospital_create_candidates',{p_organization_id:profile.organization_id,p_query:query});
  if(error) throw Error('Search failed. Try again.');
  return data || [];
}
export async function previewHospitalSubmit(profile, command) {
  assertPreview(profile);
  if(command.p_organization_id!==profile.organization_id) throw Error('Organization changed.');
  const {data,error}=await supabase.rpc('request_additional_hospital',command);
  if(error) throw Error('Facility information changed. Search again before submitting.');
  return data;
}
