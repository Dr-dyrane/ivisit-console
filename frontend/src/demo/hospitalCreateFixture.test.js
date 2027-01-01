import { handleDemoHospitalCreate } from './hospitalCreateFixture';
import { canPreviewHospitalCreate, candidateAction, buildHospitalCreateCommand, validCoordinates, validEvidence } from '../components/pages/hospitals/hospitalCreateModel';
const actor={id:'actor',role:'org_admin',is_active:true,onboarding_status:'complete',organization_id:'org',organization_scope:{state:'ready',verificationStatus:'verified'}};
const data=()=>({organizations:[{id:'org',verification_status:'verified',is_active:true}],hospitals:[{id:'own',name:'Own Hospital',provider_type:'hospital',organization_id:'org'}, {id:'foreign',name:'Foreign Hospital',provider_type:'hospital',organization_id:'other'}]});
const doc={storagePath:'onboarding/actor/doc.pdf',mimeType:'application/pdf',sizeBytes:20,documentType:'registration',originalName:'doc.pdf'};
const register=buildHospitalCreateCommand({orgId:'org',name:'New Test Hospital',address:'Test Road',lat:5,lon:6,documents:[doc]});
let seq=0; const uuid=()=>String(++seq);
const submit=(store,params=register,profile=actor)=>handleDemoHospitalCreate('request_additional_hospital',params,profile,store,uuid);
const search=(store,query)=>handleDemoHospitalCreate('get_demo_hospital_create_candidates',{p_organization_id:'org',p_query:query},actor,store,uuid);
test('only ready approved active own-org administrator in isolated Demo sees the entry',()=>{
 expect(canPreviewHospitalCreate(true,actor)).toBe(true);
 expect(canPreviewHospitalCreate(false,actor)).toBe(false);
 for(const role of ['admin','provider','dispatcher','viewer','patient','sponsor'])expect(canPreviewHospitalCreate(true,{...actor,role})).toBe(false);
 expect(canPreviewHospitalCreate(true,{...actor,organization_id:null})).toBe(false);
 expect(canPreviewHospitalCreate(true,{...actor,is_active:false})).toBe(false);
 expect(canPreviewHospitalCreate(true,{...actor,organization_scope:{state:'ready',verificationStatus:'pending'}})).toBe(false);
});
test('search returns own record, redacted foreign and unowned claim candidate',()=>{
 const store=data();expect(candidateAction(search(store,'Own')[0],'org')).toBe('existing');
 const foreign=search(store,'Foreign')[0];expect(foreign.organization_id).toBe('unavailable');expect(candidateAction(foreign,'org')).toBe('unavailable');
 expect(candidateAction(search(store,'Riverside')[0],'org')).toBe('claim');
});
test('new pending submission is stable on retry and cannot activate',()=>{
 const store=data(); const result=submit(store);expect(result.outcome).toBe('verification_pending');
 const hospital=store.hospitals.find(h=>h.id===result.facilityId);
 expect(hospital).toMatchObject({organization_id:'org',verified:false,management_activation_pending:true,status:'offline',booking_eligible:false,dispatch_eligible:false,total_beds:0});
 expect(submit(store).facilityId).toBe(result.facilityId);expect(store.organization_verification_documents).toHaveLength(1);
});
test('claim attaches exact evidence, retry does not duplicate and no ownership transfer',()=>{
 const store=data();const candidate=search(store,'Riverside')[0];
 const cmd={...register,p_existing_facility_id:candidate.id};
 const result=submit(store,cmd);expect(result.outcome).toBe('claim_review');expect(store.hospitals.find(h=>h.id===candidate.id).organization_id).toBeNull();
 expect(store.organization_verification_documents[0]).toMatchObject({facility_id:candidate.id,facility_claim_id:result.claimId,organization_id:'org'});
 expect(submit(store,cmd).claimId).toBe(result.claimId);expect(store.organization_facility_claims).toHaveLength(1);
});
test('reject foreign, stale id, stale ownership, cross scope, no evidence without mutations',()=>{
 const store=data();const candidate=search(store,'Riverside')[0];store.hospitals.push({...candidate,organization_id:'other',provider_type:'hospital'});
 for(const cmd of [{...register,p_existing_facility_id:'foreign'},{...register,p_existing_facility_id:'unknown'},{...register,p_existing_facility_id:candidate.id},{...register,p_organization_id:'other'},{...register,p_documents:[]}])expect(()=>submit(store,cmd)).toThrow();
 expect(store.organization_verification_documents).toBeUndefined();expect(store.hospitals).toHaveLength(3);
 expect(()=>submit(store,register,{...actor,role:'provider'})).toThrow();
});
test('evidence and location checks',()=>{expect(validCoordinates('',5)).toBe(false);expect(validCoordinates(91,5)).toBe(false);expect(validCoordinates(5,6)).toBe(true);expect(validEvidence({type:'application/pdf',size:10})).toBe(true);expect(validEvidence({type:'text/html',size:10})).toBe(false);});

test('live search rejects old results while typing, in-flight, failed, and cleared',()=>{
 const {getHospitalCreateSearchState}=require('../components/pages/hospitals/hospitalCreateModel');
 const old={key:'North',rows:[{id:'1'}]};
 expect(getHospitalCreateSearchState('North','North',old)).toEqual({status:'ready',rows:[{id:'1'}]});
 expect(getHospitalCreateSearchState('South','North',old)).toEqual({status:'loading',rows:[]});
 expect(getHospitalCreateSearchState('South','South',old)).toEqual({status:'loading',rows:[]});
 expect(getHospitalCreateSearchState('South','South',{key:'South',error:true})).toEqual({status:'error',rows:[]});
 expect(getHospitalCreateSearchState('','South',old)).toEqual({status:'idle',rows:[]});
});

test('same-org card uses compact Added visually while retaining explicit accessible ownership wording',()=>{
 const {hospitalCandidateMeta}=require('../components/pages/hospitals/hospitalCreateModel');
 expect(hospitalCandidateMeta('existing')).toEqual({label:'Added',ariaLabel:'In your organization'});
 expect(hospitalCandidateMeta('claim')).toEqual({label:'Claim',ariaLabel:'Claim'});
 expect(hospitalCandidateMeta('unavailable')).toEqual({label:'Unavailable',ariaLabel:'Unavailable'});
});
test('pending or changes-requested additional claim appends exact evidence without overwriting prior evidence',()=>{
 const store=data();const candidate=search(store,'Riverside')[0];
 const cmd={...register,p_existing_facility_id:candidate.id};
 const initial=submit(store,cmd);
 const claim=store.organization_facility_claims[0], prior=store.organization_verification_documents[0];
 Object.assign(claim,{status:'changes_requested',review_note:'Current licence'});
 const original={...prior};
 const correction={...cmd,p_documents:[{...doc,documentType:'license',storagePath:'onboarding/actor/licence.pdf'}]};
 expect(submit(store,correction)).toMatchObject({claimStatus:'pending',claimId:initial.claimId});
 expect(store.organization_facility_claims).toHaveLength(1);
 expect(store.organization_verification_documents[0]).toEqual(original);
 expect(store.organization_verification_documents[1]).toMatchObject({document_type:'license',facility_claim_id:initial.claimId,review_status:'pending'});
 expect(claim.review_note).toBeNull();
 expect(store.hospitals.find(h=>h.id===candidate.id)).toMatchObject({organization_id:null,verified:false,status:'offline'});
 expect(submit(store,correction).claimId).toBe(initial.claimId);
 expect(store.organization_verification_documents).toHaveLength(2);
});
test('coordinate validation rejects absent or boolean values and mismatched Demo scope',()=>{
 for(const invalid of [null,undefined,false,true,'', ' '])expect(validCoordinates(invalid,2)).toBe(false);
 expect(validCoordinates('0',0)).toBe(true);
 expect(canPreviewHospitalCreate(true,{...actor,organization_scope:{...actor.organization_scope,organizationId:'other'}})).toBe(false);
 expect(candidateAction({organization_id:'org',retired_at:'2026-12-27'},'org')).toBe('unavailable');
});

test('checked synthetic evidence retry uses exact document revision and preserves newer decision',()=>{
 const {handleDemoFacilityReview}=require('./hospitalCreateFixture');
 const admin={id:'admin',role:'admin',is_active:true},second={...admin,id:'second'};
 const doc={id:'doc',organization_id:'org',facility_id:'facility',facility_claim_id:'claim',review_status:'pending',reviewed_at:null,reviewed_by:null,rejection_reason:null};
 const original={...doc},world={organization_verification_documents:[doc]};
 const invoke=(actor,decision,note,expected)=>handleDemoFacilityReview('review_organization_verification_document_checked',{p_document_id:'doc',p_decision:decision,p_note:note,p_expected_revision:expected},actor,world);
 const receipt=invoke(admin,'accept',null,original);expect(receipt).toMatchObject({status:'accepted',facilityId:'facility',facilityClaimId:'claim',reviewedBy:'admin'});
 expect(invoke(admin,'accept',null,original)).toEqual(receipt);
 const accepted={...doc};invoke(second,'reject','newer',accepted);const rejected={...doc};
 expect(()=>invoke(admin,'accept',null,original)).toThrow('EVIDENCE_REVIEW_REFRESH_REQUIRED');expect(doc).toEqual(rejected);
 expect(()=>invoke(second,'reject','newer',{...accepted,facility_claim_id:null})).toThrow('EVIDENCE_REVIEW_REFRESH_REQUIRED');
 expect(invoke(second,'reject','newer',accepted)).toMatchObject({status:'rejected',rejectionReason:'newer'});expect(doc).toEqual(rejected);
});

test('initial synthetic claim review keeps exact receipt and prevents stale ownership link',()=>{
 const {handleDemoFacilityReview}=require('./hospitalCreateFixture');
 const admin={id:'admin',role:'admin',is_active:true},second={...admin,id:'second'};
 const claim={id:'initial',organization_id:'org',facility_id:'facility',submitted_by:'applicant',additional_facility_claim:false,status:'pending',claim_note:'Original',review_note:null,reviewed_at:null,reviewed_by:null,updated_at:'2027-01-01T10:00:00.123Z'};
 const facility={id:'facility',organization_id:null,org_admin_id:null,retired_at:null,dispatch_eligible:false,updated_at:'2027-01-01T10:00:00.123Z'};
 const original={...claim},world={organization_facility_claims:[claim],hospitals:[facility],organization_verification_documents:[{organization_id:'org',facility_claim_id:'initial',review_status:'accepted'}]};
 const invoke=(actor,decision,note,expected)=>handleDemoFacilityReview('review_initial_facility_claim_checked',{p_claim_id:'initial',p_decision:decision,p_note:note,p_expected_revision:expected},actor,world);
 const rejection=invoke(second,'reject','newer',original);const rejected={...claim};expect(rejection).toMatchObject({status:'rejected',facilityOwnershipLinked:false});
 expect(()=>invoke(admin,'approve',null,original)).toThrow('CLAIM_REVIEW_REFRESH_REQUIRED');expect(claim).toEqual(rejected);expect(facility.organization_id).toBeNull();
 const accepted=invoke(admin,'approve',null,rejected);expect(accepted).toMatchObject({status:'approved',facilityOwnershipLinked:true,reviewedBy:'admin'});
 const linked={...facility},approved={...claim};expect(invoke(admin,'approve',null,rejected)).toEqual(accepted);expect(facility).toEqual(linked);expect(claim).toEqual(approved);
 expect(facility.dispatch_eligible).toBe(false);
 expect(()=>invoke(admin,'approve',null,{...rejected,additional_facility_claim:true})).toThrow('CLAIM_REVIEW_REFRESH_REQUIRED');
});
