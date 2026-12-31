import {supabase} from '../lib/supabase';
import {loadRegistrationDraft,saveRegistrationDraft,sanitizeRegistrationForm,discardRegistrationDraft} from './registrationDraftService';
import {onboardingService} from './onboardingService';
jest.mock('../lib/supabase',()=>({supabase:{auth:{getSession:jest.fn()},storage:{from:jest.fn()},rpc:jest.fn()}}));
const owner='10000000-0000-4000-8000-000000000001';
const form={organizationMode:'new',organizationType:'hospital',organizationName:'Fixture Hospital',documents:[],adminPassword:'secret',termsAccepted:true,facilityLookup:'stale'};
let current, bucket;
beforeAll(()=>Object.defineProperty(globalThis,'crypto',{configurable:true,value:require('crypto').webcrypto}));
beforeEach(()=>{
  current=null;
  jest.clearAllMocks();
  supabase.auth.getSession.mockResolvedValue({data:{session:{user:{id:owner,email:'fixture@example.invalid'}}}});
  bucket={upload:jest.fn().mockImplementation(async(path,file,options)=>{
    if(path.endsWith('current.json'))current={status:'saved',...options.metadata.registrationDraft};
    return {data:{path},error:null};
  }),info:jest.fn(),remove:jest.fn(async paths=>({data:paths.map(name=>({name})),error:null}))};
  supabase.storage.from.mockReturnValue(bucket);
  supabase.rpc.mockImplementation(async(name,{p_payload:p})=>({data:p.action==='read_registration_draft'?current||{status:'none'}:null,error:null}));
});
it('stores only safe progress, supports empty-document stages and fresh session restore',async()=>{
  expect(sanitizeRegistrationForm(form)).not.toHaveProperty('adminPassword');
  const saved=await saveRegistrationDraft(owner,1,1,form);
  expect(saved).toMatchObject({status:'saved',step:1,card:1,form:{organizationType:'hospital'},documents:[]});
  expect(saved.form).not.toHaveProperty('termsAccepted');expect(saved.form).not.toHaveProperty('facilityLookup');
  expect(bucket.upload).toHaveBeenCalledWith('onboarding/'+owner+'/drafts/current.json',expect.any(Blob),expect.objectContaining({upsert:true}));
  expect(await loadRegistrationDraft(owner)).toMatchObject({step:1,card:1,documentItems:[]});
});
it('uploads document once, restores metadata without browser bytes, reuses immutable path on subsequent save',async()=>{
  const file=new File(['fixture'],'fixture.pdf',{type:'application/pdf'});
  const saved=await saveRegistrationDraft(owner,3,2,{...form,documents:[{file,documentType:'registration'}]});
  const restored=await loadRegistrationDraft(owner);
  expect(restored.documentItems[0]).toMatchObject({storagePath:saved.documents[0].storagePath,file:{name:'fixture.pdf',size:7}});
  expect(restored.documentItems[0].file).not.toBeInstanceOf(File);
  await saveRegistrationDraft(owner,3,3,{...form,documents:restored.documentItems});
  expect(bucket.upload.mock.calls.filter(([path])=>path.endsWith('.pdf'))).toHaveLength(1);
});
it('rejects failed/ambiguous save without exact readback; lost response after commit reconciles',async()=>{
  bucket.upload.mockImplementationOnce(async()=>({error:new Error('network')}));
  await expect(saveRegistrationDraft(owner,1,0,form)).rejects.toThrow();
  bucket.upload.mockImplementationOnce(async(path,file,options)=>{current={status:'saved',...options.metadata.registrationDraft};throw Error('lost response');});
  await expect(saveRegistrationDraft(owner,1,0,form)).resolves.toMatchObject({status:'saved'});
});
it('cross-account guard and deliberate owner discard',async()=>{
  const doc=new File(['fixture'],'fixture.pdf',{type:'application/pdf'});
  await saveRegistrationDraft(owner,3,2,{...form,documents:[{file:doc,documentType:'registration'}]});
  await expect(loadRegistrationDraft('other')).rejects.toThrow();
  expect(await discardRegistrationDraft(owner)).toBe(true);
  expect(bucket.remove.mock.calls[0][0]).toEqual(['onboarding/'+owner+'/drafts/current.json']);
  expect(bucket.remove.mock.calls[1][0][0]).toContain('/drafts/files/');
});
it('canonical final submit consumes exact saved refs, does not upload again or remove known/uncertain draft',async()=>{
  const file=new File(['fixture'],'fixture.pdf',{type:'application/pdf'});
  const data={...form,address:'1 Fixture Road',city:'Fixture City',state:'CA',contactEmail:'fixture@example.invalid',documents:[{file,documentType:'registration'}]};
  const saved=await saveRegistrationDraft(owner,3,3,data);
  const count=bucket.upload.mock.calls.length;
  supabase.rpc.mockResolvedValueOnce({data:{success:true,provisioningVerified:true,authUserId:owner,organization:{id:'org',walletState:'ready'},draftReceipt:{saveId:saved.saveId,documents:[{storagePath:saved.documents[0].storagePath,documentId:'doc'}]}}});
  await expect(onboardingService.submitOnboarding(data,saved)).resolves.toMatchObject({authUserId:owner});
  expect(bucket.upload.mock.calls).toHaveLength(count);
  supabase.rpc.mockResolvedValueOnce({error:{message:'DRAFT_STALE'}});
  await expect(onboardingService.submitOnboarding(data,saved)).rejects.toMatchObject({code:'DRAFT_STALE'});
  expect(bucket.remove).not.toHaveBeenCalled();
});
