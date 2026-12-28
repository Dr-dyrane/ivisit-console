import {canReviewEvidence,evidenceTargets,createSampleEvidence,createSampleEvidenceReceipt} from './postRegistrationEvidenceReviewModel';
const actorId='11111111-1111-4111-8111-111111111111';
const orgId='22222222-2222-4222-8222-222222222222';
const facilityId='33333333-3333-4333-8333-333333333333';
const documentId='44444444-4444-4444-8444-444444444444';
const profile={id:actorId,role:'org_admin',organization_id:orgId,onboarding_status:'complete'};
const organization={id:orgId,name:'Sample organization',is_active:true,verification_status:'verified'};
const facility={id:facilityId,organization_id:orgId,verified:true,verification_status:'verified'};
test('only own active verified organization in isolated demo can review evidence',()=>{
 expect(canReviewEvidence({demo:true,profile,organization})).toBe(true);
 for(const invalid of [{demo:false},{profile:{...profile,role:'admin'}},{profile:{...profile,onboarding_status:'pending'}},{organization:{...organization,id:facilityId}},{organization:{...organization,is_active:false}},{organization:{...organization,verification_status:'pending'}}])
   expect(canReviewEvidence({demo:true,profile,organization,...invalid})).toBe(false);
});
test('target is explicit organization or independently eligible facility',()=>{
 expect(evidenceTargets(organization,facility).map(target=>target.facilityId)).toEqual([null,facilityId]);
 for(const invalid of [{retired_at:'2026-12-28'},{verified:false},{organization_id:documentId},{verification_status:'pending'}])
  expect(evidenceTargets(organization,{...facility,...invalid}).map(target=>target.facilityId)).toEqual([null]);
});
test('exact synthetic receipt retains target, identity and pending review, not approval',()=>{
 const document=createSampleEvidence('license',documentId);
 const target=evidenceTargets(organization,facility)[1];
 const receipt=createSampleEvidenceReceipt({target,documents:[document],actorId});
 expect(receipt).toMatchObject({outcome:'evidence_submitted',organizationId:orgId,facilityId,insertedCount:1,simulated:true,documents:[{documentId,storagePath:'onboarding/'+actorId+'/'+documentId+'.pdf',reviewStatus:'pending'}]});
 expect(createSampleEvidenceReceipt({target,documents:[document,document],actorId})).toBeNull();
 expect(createSampleEvidenceReceipt({target,documents:[],actorId})).toBeNull();
 expect(createSampleEvidence('unknown',documentId)).toBeNull();
 expect(createSampleEvidenceReceipt({target:evidenceTargets(organization,facility)[0],documents:[document],actorId}).facilityId).toBeNull();
});
