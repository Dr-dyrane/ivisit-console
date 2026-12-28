// Read-only register of uploaded verification evidence, using the caller's
// existing authenticated PostgREST and Storage permissions. No privileged key,
// public URL, review mutation, or new database receiver is involved.
import { supabase } from '../lib/supabase';
import { getCurrentUser } from './authService';

export const evidenceScopeAllowed = (actor, organizationId) =>
  Boolean(actor?.id && organizationId && (actor.role === 'admin' ||
    (actor.role === 'org_admin' && actor.organization_id === organizationId)));

export const canOpenEvidence = (actor, document) =>
  evidenceScopeAllowed(actor, document?.organization_id) &&
  (actor.role === 'admin' || actor.id === document.uploaded_by);

const matchesScope = (doc,scope) => doc?.organization_id===scope.organizationId && (scope.exactFacility ? doc.facility_id===scope.facilityId : (!scope.facilityId || doc.facility_id===scope.facilityId));

const scopeQuery = (q, organizationId, facilityId, exactFacility) => {
  const scoped = q.eq('organization_id', organizationId);
  return facilityId ? scoped.eq('facility_id', facilityId) : exactFacility ? scoped.is('facility_id',null) : scoped;
};

async function authorizedActor({organizationId, facilityId}) {
  const actor = await getCurrentUser({force:true, quiet:true});
  if (!evidenceScopeAllowed(actor, organizationId)) return null;
  if (facilityId) {
    const {data, error} = await supabase.from('hospitals').select('id,organization_id')
      .eq('id',facilityId).maybeSingle();
    if (error || data?.organization_id !== organizationId) return null;
  }
  return actor;
}

export async function readVerificationEvidence(scope) {
  const actor=await authorizedActor(scope);
  if (!actor) return null;
  const {data,error}=await scopeQuery(supabase.from('organization_verification_documents')
    .select('id,organization_id,facility_id,uploaded_by,original_name,document_type,review_status,created_at'),
    scope.organizationId,scope.facilityId,scope.exactFacility).order('created_at',{ascending:false});
  if (error) throw new Error('Documents could not be loaded.');
  return (data||[]).filter(doc=>matchesScope(doc,scope)).map(doc=>({id:doc.id,name:doc.original_name,type:doc.document_type,status:doc.review_status,canOpen:canOpenEvidence(actor,doc)}));
}

export async function openVerificationEvidence(scope, documentId) {
  const denied=()=>new Error('Document could not be opened.');
  const actor=await authorizedActor(scope);
  if(!actor||!documentId || (scope.expectedActorId && (actor.id!==scope.expectedActorId || actor.role!=='admin'))) throw denied();
  const {data:doc,error}=await scopeQuery(supabase.from('organization_verification_documents')
    .select('id,organization_id,facility_id,uploaded_by,storage_path'),scope.organizationId,scope.facilityId,scope.exactFacility)
    .eq('id',documentId).maybeSingle();
  if(error||doc?.id!==documentId||!matchesScope(doc,scope)||!canOpenEvidence(actor,doc))throw denied();
  const file=doc.storage_path;
  if(!file?.startsWith('onboarding/'+doc.uploaded_by+'/')||file.includes('..')||! /\.(pdf|jpe?g|png)$/i.test(file))throw denied();
  if(scope.expectedActorId){
    const {data,error}=await supabase.auth.getSession();
    if(error||data?.session?.user?.id!==scope.expectedActorId)throw denied();
  }
  const {data,error:signError}=await supabase.storage.from('documents').createSignedUrl(file,60);
  if(signError||!data?.signedUrl)throw denied();
  try {
    const url=new URL(data.signedUrl);
    if(url.protocol!=='https:'&&!(url.protocol==='http:'&&['localhost','127.0.0.1','[::1]'].includes(url.hostname)))throw denied();
    return url.href;
  }catch {throw denied();}
}
