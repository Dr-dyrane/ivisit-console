import { supabase } from '../lib/supabase';
import { preparePostRegistrationEvidence, submitPostRegistrationEvidence } from './onboardingService';

jest.mock('../lib/supabase', () => ({supabase: {
  auth: {getSession: jest.fn()}, storage: {from: jest.fn()}, rpc: jest.fn(),
}}));

const scope = {organizationId:'org', facilityId:'facility'};
const documents = [{documentType:'license', file:{name:'license.pdf',type:'application/pdf',size:128}}];
const projection = {profile:{id:'actor',role:'org_admin',onboarding_status:'complete'},
  organizationScope:{organizationId:'org',state:'ready',verificationStatus:'verified',facilityIds:['facility']}};
let bucket;
let reply;
beforeEach(() => {
  jest.clearAllMocks();
  reply = undefined;
  bucket = {upload:jest.fn().mockResolvedValue({error:null}),remove:jest.fn()};
  supabase.storage.from.mockReturnValue(bucket);
  supabase.auth.getSession.mockResolvedValue({data:{session:{user:{id:'actor'}}}});
  supabase.rpc.mockImplementation(async (name) => name==='get_console_identity_projection' ? {data:projection} : reply);
});
const makeReceipt=(batch,overrides={})=>({outcome:'evidence_submitted',
  organizationId:batch.organizationId,facilityId:batch.facilityId,insertedCount:1,
  documents:batch.documents.map((doc,i)=>({documentId:'document-'+i,storagePath:doc.storagePath,reviewStatus:'pending'})),...overrides});

it('uses exact existing receiver and explicit facility, same-ID replay with no further upload', async()=>{
  const batch=await preparePostRegistrationEvidence(scope,documents);
  reply={data:makeReceipt(batch)};
  expect(await submitPostRegistrationEvidence(batch)).toMatchObject({insertedCount:1});
  expect(supabase.rpc).toHaveBeenLastCalledWith('provision_console_organization',{p_payload:{
    action:'append_verification_evidence',...scope,documents:batch.documents}});
  reply={data:makeReceipt(batch,{insertedCount:0,documents:[{documentId:'document-0',storagePath:batch.documents[0].storagePath,reviewStatus:'accepted'}]})};
  expect(await submitPostRegistrationEvidence(batch)).toMatchObject({insertedCount:0});
  expect(bucket.upload).toHaveBeenCalledTimes(1);
  expect(bucket.remove).not.toHaveBeenCalled();
});
it('requires explicit null for organization and denies unscoped facility before upload', async()=>{
  await expect(preparePostRegistrationEvidence({organizationId:'org'},documents)).rejects.toMatchObject({code:'EVIDENCE_TARGET_REQUIRED'});
  await expect(preparePostRegistrationEvidence({...scope,facilityId:'other'},documents)).rejects.toMatchObject({code:'EVIDENCE_SCOPE_FORBIDDEN'});
  expect(bucket.upload).not.toHaveBeenCalled();
  const batch=await preparePostRegistrationEvidence({...scope,facilityId:null},documents);
  reply={data:makeReceipt(batch)};
  await submitPostRegistrationEvidence(batch);
  expect(supabase.rpc.mock.calls.at(-1)[1].p_payload.facilityId).toBeNull();
});
it('retains exact uploaded batch for malformed, missing or mismatched receipt; never deletes', async()=>{
  const batch=await preparePostRegistrationEvidence(scope,documents);
  for (const response of [undefined, {error:{message:'Failed to fetch'}}, {data:{success:true}},
      {data:makeReceipt(batch,{facilityId:null})}, {data:makeReceipt(batch,{documents:[]})}]) {
    reply=response;
    await expect(submitPostRegistrationEvidence(batch)).rejects.toMatchObject({code:'EVIDENCE_RECEIPT_UNCERTAIN'});
  }
  expect(bucket.remove).not.toHaveBeenCalled();
  expect(bucket.upload).toHaveBeenCalledTimes(1);
});
it('does not accept role or identity drift across a retained batch',async()=>{
  const batch=await preparePostRegistrationEvidence(scope,documents);
  supabase.auth.getSession.mockResolvedValue({data:{session:{user:{id:'other'}}}});
  await expect(submitPostRegistrationEvidence(batch)).rejects.toMatchObject({code:'EVIDENCE_SCOPE_FORBIDDEN'});
  expect(supabase.rpc.mock.calls.filter(([name])=>name==='provision_console_organization')).toHaveLength(0);
  expect(bucket.remove).not.toHaveBeenCalled();
});

it('requires the same actor that selected the upload before preparing Storage objects',async()=>{
 await expect(preparePostRegistrationEvidence({...scope,actorId:'other'},documents)).rejects.toMatchObject({code:'EVIDENCE_SCOPE_FORBIDDEN'});
 expect(bucket.upload).not.toHaveBeenCalled();
});