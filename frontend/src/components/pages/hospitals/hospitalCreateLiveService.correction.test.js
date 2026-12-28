import {createHospitalLiveAdapter} from './hospitalCreateLiveService';
const claim={id:'claim',organization_id:'org',facility_id:'hospital',status:'changes_requested',additional_facility_claim:true,review_note:'Licence',updated_at:'2026-12-26'};
const candidate={id:'hospital',action:'claim',name:'Hospital',additionalClaim:claim};
const profile={id:'actor',role:'org_admin',is_active:true,onboarding_status:'complete',organization_id:'org',organization_scope:{state:'ready',organizationId:'org',verificationStatus:'verified'}};
const input={candidate,file:{name:'new.pdf',type:'application/pdf',size:20},documentType:'license'};
const receipt={outcome:'claim_review',facilityId:'hospital',claimId:'claim',claimStatus:'pending'};
const evidence={id:'evidence',organization_id:'org',facility_id:'hospital',facility_claim_id:'claim',uploaded_by:'actor',storage_path:'onboarding/actor/new.pdf'};
function fake({reads=[[claim],[claim]], response=receipt, readback=[evidence]}={}){
 let read=0;const bucket={upload:jest.fn(async()=>({error:null})), remove:jest.fn(async()=>({error:null}))};
 const client={auth:{getUser:jest.fn(async()=>({data:{user:{id:'actor'}}}))},storage:{from:jest.fn(()=>bucket)},rpc:jest.fn(async(name)=>name==='request_additional_hospital'?{data:response}:{data:[]}),from:jest.fn(table=>{
 const q={select:()=>q,eq:()=>q,in:()=>q,then:resolve=>resolve({data:table==='organization_facility_claims'?reads[read++]:readback})};return q;
 })};
 return {client,bucket,adapter:createHospitalLiveAdapter(client,true,()=> 'new')};
}
test('correction uses authorized account, exact receiver, typed evidence, and persisted evidence readback',async()=>{
 const {client,bucket,adapter}=fake();await expect(adapter.submit(profile,input)).resolves.toEqual(receipt);
 expect(bucket.upload).toHaveBeenCalledWith('onboarding/actor/new.pdf',input.file,{cacheControl:'3600',upsert:false});
 expect(client.rpc).toHaveBeenCalledWith('request_additional_hospital',{p_organization_id:'org',p_existing_facility_id:'hospital',p_name:null,p_address:null,p_latitude:null,p_longitude:null,p_documents:[{storagePath:'onboarding/actor/new.pdf',documentType:'license',originalName:'new.pdf',mimeType:'application/pdf',sizeBytes:20}]});
 expect(bucket.remove).not.toHaveBeenCalled();
});
test.each(['admin','viewer','doctor'])('does not expose authority to %s',async(role)=>{
 const {client,bucket,adapter}=fake();await expect(adapter.submit({...profile,role},input)).rejects.toThrow('not available');
 expect(client.rpc).not.toHaveBeenCalled();expect(bucket.upload).not.toHaveBeenCalled();
});
test('stale pre-upload fails before any storage or command operation',async()=>{
 const {client,bucket,adapter}=fake({reads:[[]]});await expect(adapter.submit(profile,input)).rejects.toThrow('Claim changed');
 expect(bucket.upload).not.toHaveBeenCalled();expect(client.rpc).not.toHaveBeenCalledWith('request_additional_hospital',expect.anything());
});
test('stale after upload removes only unsubmitted object and does not call command',async()=>{
 const {client,bucket,adapter}=fake({reads:[[claim],[]]});await expect(adapter.submit(profile,input)).rejects.toThrow('Claim changed');
 expect(bucket.remove).toHaveBeenCalledWith(['onboarding/actor/new.pdf']);expect(client.rpc).not.toHaveBeenCalledWith('request_additional_hospital',expect.anything());
});
test.each([{response:{...receipt,claimId:'other'}},{readback:[]}])('uncertain receipt or evidence retains storage',async(opts)=>{
 const {bucket,adapter}=fake(opts);await expect(adapter.submit(profile,input)).rejects.toMatchObject({code:'SUBMISSION_UNCERTAIN'});
 expect(bucket.remove).not.toHaveBeenCalled();
});
test('principal changed before confirmation: no upload or command',async()=>{
 const {client,bucket,adapter}=fake();
 await expect(adapter.submit(profile,input,{isCurrent:()=>false})).rejects.toThrow('account changed');
 expect(bucket.upload).not.toHaveBeenCalled();expect(client.rpc).not.toHaveBeenCalled();
});
