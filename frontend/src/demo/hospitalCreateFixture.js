import {candidateAction,validCoordinates} from '../components/pages/hospitals/hospitalCreateModel';
const norm=value=>String(value||'').trim().toLowerCase().replace(/\s+/g,' ');
export const CLAIM_FIXTURE={id:'00000000-1111-4000-8000-000000000998',name:'Riverside Hospital',address:'18 Demo Riverside Road',organization_id:null,verified:false,verification_status:'pending',status:'offline',booking_eligible:false,dispatch_eligible:false,provider_type:'hospital',total_beds:0,available_beds:0,icu_beds_available:0,ambulances_count:0,bed_availability:{total:0,available:0},emergency_eligible:false,management_activation_pending:true};
const denied=()=>{throw Error('Denied or stale facility selection');};
export function handleDemoHospitalCreate(command,p,profile,store,uuid=()=>crypto.randomUUID(),includeClaimFixture=true){
 if(profile.role!=='org_admin'||profile.is_active!==true||!profile.organization_id||p.p_organization_id!==profile.organization_id) return denied();
 const org=store.organizations.find(o=>o.id===profile.organization_id);
 if(!org||org.verification_status!=='verified'||org.is_active!==true)return denied();
 const orgId=profile.organization_id;
 const directory=()=>[...store.hospitals,...(!includeClaimFixture||store.hospitals.some(h=>h.id===CLAIM_FIXTURE.id)?[]:[CLAIM_FIXTURE])];
 if(command==='get_demo_hospital_create_candidates'){
   const q=norm(p.p_query);if(q.length<2)return [];
   return directory().filter(h=>h.provider_type==='hospital'&&(norm(h.name).includes(q)||norm(h.address).includes(q))).map(h=>({id:h.id,name:h.name,address:h.address,organization_id:h.organization_id?(h.organization_id===orgId?orgId:'unavailable'):null,verified:h.verified,status:h.status,dispatch_eligible:h.dispatch_eligible,retired_at:h.retired_at}));
 }
 if(command!=='request_additional_hospital')return denied();
 let h=directory().find(row=>row.id===p.p_existing_facility_id);
 if(p.p_existing_facility_id&&!h)return denied();
 if(!p.p_existing_facility_id){
   if(!norm(p.p_name)||!norm(p.p_address)||!validCoordinates(p.p_latitude,p.p_longitude))return denied();
   const matches=directory().filter(row=>(norm(row.name)===norm(p.p_name)&&norm(row.address)===norm(p.p_address))||(row.latitude===p.p_latitude&&row.longitude===p.p_longitude));if(matches.length>1)return denied();h=matches[0];
   if(h&&(h.organization_id!==orgId||norm(h.name)!==norm(p.p_name)||norm(h.address)!==norm(p.p_address)))return denied();
 }
 if(h&&h.organization_id===orgId&&!h.retired_at)return {outcome:'existing',facilityId:h.id,verificationStatus:h.verification_status};
 if(h&&candidateAction(h,orgId)!=='claim')return denied();
 const scopedClaims=(store.organization_facility_claims||[]).filter(row=>row.facility_id===h?.id&&row.organization_id===orgId);
 const prev=scopedClaims.length===1&&scopedClaims[0].additional_facility_claim===true&&['pending','changes_requested'].includes(scopedClaims[0].status)?scopedClaims[0]:null;
 if(scopedClaims.length&&!prev)return denied();
 if((store.organization_facility_claims||[]).some(row=>row.facility_id===h?.id&&row.organization_id!==orgId&&['pending','approved','changes_requested'].includes(row.status)))return denied();
 if(!p.p_documents?.length||p.p_documents.length>3||p.p_documents.some(doc=>!doc.storagePath?.startsWith('onboarding/'+profile.id+'/')||!['application/pdf','image/jpeg','image/png'].includes(doc.mimeType)||doc.sizeBytes<=0||doc.sizeBytes>10485760||
   doc.documentType&&!['registration','license','identity','other'].includes(doc.documentType)))return denied();
 const already=store.organization_verification_documents||[];
 if(p.p_documents.some(doc=>already.some(d=>d.storage_path===doc.storagePath&&(d.organization_id!==orgId||d.facility_id!==h?.id||d.facility_claim_id!==prev?.id||d.uploaded_by!==profile.id))))return denied();
 if(prev){
  let added=0;
  for(const doc of p.p_documents){
   if(already.some(d=>d.storage_path===doc.storagePath))continue;
   already.push({id:uuid(),organization_id:orgId,facility_id:h.id,facility_claim_id:prev.id,uploaded_by:profile.id,document_type:doc.documentType||'registration',storage_path:doc.storagePath,original_name:doc.originalName,mime_type:doc.mimeType,size_bytes:doc.sizeBytes,review_status:'pending'});
   added++;
  }
  store.organization_verification_documents=already;
  if(prev.status==='changes_requested'&&added)Object.assign(prev,{status:'pending',review_note:null,reviewed_at:null,reviewed_by:null,updated_at:new Date().toISOString()});
  return {outcome:'claim_review',facilityId:h.id,claimId:prev.id,claimStatus:prev.status,verificationStatus:h.verification_status};
 }
 const newFacility=!h;
 h=h||{id:uuid(),name:p.p_name,address:p.p_address,latitude:p.p_latitude,longitude:p.p_longitude,organization_id:orgId,provider_type:'hospital',provider_source:'manual_seed',verified:false,verification_status:'pending',management_activation_pending:true,status:'offline',booking_eligible:false,dispatch_eligible:false,emergency_eligible:false,total_beds:0,available_beds:0,icu_beds_available:0,ambulances_count:0,bed_availability:{standard:0,icu:0,total:0,available:0},created_at:new Date().toISOString(),updated_at:new Date().toISOString()};
 if(!store.hospitals.some(row=>row.id===h.id))store.hospitals.push({...h});
 store.organization_facility_claims ||= [];
 store.organization_verification_documents ||= [];
 const claim=newFacility?null:{id:uuid(),organization_id:orgId,facility_id:h.id,submitted_by:profile.id,status:'pending',additional_facility_claim:true,created_at:new Date().toISOString()};
 if(claim)store.organization_facility_claims.push(claim);
 for(const doc of p.p_documents)store.organization_verification_documents.push({id:uuid(),organization_id:orgId,facility_id:h.id,facility_claim_id:claim?.id||null,uploaded_by:profile.id,document_type:doc.documentType||'registration',storage_path:doc.storagePath,original_name:doc.originalName,mime_type:doc.mimeType,size_bytes:doc.sizeBytes,review_status:'pending'});
 return {outcome:newFacility?'verification_pending':'claim_review',facilityId:h.id,claimId:claim?.id||null,claimStatus:claim?.status||null,verificationStatus:'pending'};
}

export function hasAcceptedFacilityEvidence(world,hospital){
 const org=world.organizations.find(o=>o.id===hospital.organization_id&&o.is_active&&o.verification_status==='verified');
 if(!org)return false;
 const claim=(world.organization_facility_claims||[]).find(c=>c.facility_id===hospital.id&&c.organization_id===org.id&&c.additional_facility_claim&&c.status==='approved');
 return (world.organization_verification_documents||[]).some(d=>d.facility_id===hospital.id&&d.organization_id===org.id&&d.review_status==='accepted'&&(!d.facility_claim_id||d.facility_claim_id===claim?.id));
}
export function handleDemoFacilityReview(command,p,actor,world){
 if(actor.role!=='admin'||!actor.is_active)return denied();
 const now=new Date().toISOString(), note=String(p.p_note||'').trim();
 if(note.length>1000||!['approve','accept'].includes(p.p_decision)&&!note)return denied();
 if(command==='review_organization_verification_document'){
  const document=(world.organization_verification_documents||[]).find(d=>d.id===p.p_document_id);
  const status=({accept:'accepted',reject:'rejected',request_changes:'changes_requested'})[p.p_decision];
  if(!document||!status)return denied();
  Object.assign(document,{review_status:status,rejection_reason:status==='accepted'?null:note,reviewed_at:now,reviewed_by:actor.id});
  return {success:true,documentId:document.id,status,organizationId:document.organization_id,
    facilityClaimId:document.facility_claim_id??null,reviewedBy:document.reviewed_by,reviewedAt:document.reviewed_at};
 }
 if(command!=='review_console_facility_claim')return denied();
 const claim=(world.organization_facility_claims||[]).find(c=>c.id===p.p_claim_id);
 const facility=world.hospitals.find(h=>h.id===claim?.facility_id&&!h.retired_at);
 const status=({approve:'approved',reject:'rejected',request_changes:'changes_requested'})[p.p_decision];
 if(!claim||!facility||!status||claim.status==='approved'&&status!=='approved')return denied();
 if(status==='approved'){
   if(facility.organization_id&&facility.organization_id!==claim.organization_id||!(world.organization_verification_documents||[]).some(d=>d.facility_claim_id===claim.id&&d.organization_id===claim.organization_id&&d.review_status==='accepted'))return denied();
   Object.assign(facility,{organization_id:claim.organization_id,org_admin_id:claim.submitted_by,updated_at:now});
 }
 Object.assign(claim,{status,review_note:note,reviewed_at:now,reviewed_by:actor.id,updated_at:now});
 return {success:true,claimId:claim.id,organizationId:claim.organization_id,facilityId:claim.facility_id,status,facilityOwnershipLinked:status==='approved'};
}
