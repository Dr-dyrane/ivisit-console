import { supabase } from '../lib/supabase';
import { evidenceFileError } from '../components/onboarding/onboardingEvidence';

const BUCKET='documents';
const FIELDS=['organizationMode','organizationType','organizationName','facilitySearch','existingFacilityId','existingFacilityName','existingFacilityAddress','registrationNumber','contactEmail','phone','country','district','address','city','state','claimNote'];
const extensions={'application/pdf':'pdf','image/jpeg':'jpg','image/png':'png'};
const fileUploads=new WeakMap();
const id=()=>globalThis.crypto.randomUUID?.()||Array.from(globalThis.crypto.getRandomValues(new Uint8Array(16)),(byte,index)=>{
  if(index===6)byte=(byte&15)|64;if(index===8)byte=(byte&63)|128;
  return ([4,6,8,10].includes(index)?'-':'')+byte.toString(16).padStart(2,'0');
}).join('');
const err=(message='Your progress could not be saved. Try again.')=>new Error(message);
const canonical=value=>Array.isArray(value)?value.map(canonical):value!==null&&typeof value==='object'?Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])])):value;
const equal=(a,b)=>JSON.stringify(canonical(a))===JSON.stringify(canonical(b));
export function sanitizeRegistrationForm(form){
  const safe=Object.fromEntries(FIELDS.filter(k=>typeof form[k]==='string'||form[k]===null).map(k=>[k,form[k]]));
  const {lat,lng}=form.location||{};
  safe.location=Number.isFinite(lat)&&Number.isFinite(lng)&&Math.abs(lat)<=90&&Math.abs(lng)<=180?{lat,lng}:null;
  return safe;
}
const actor=async()=>{
  const {data,error}=await supabase.auth.getSession();
  if(error||!data?.session?.user?.id)throw err('Sign in again to save or resume registration.');
  return data.session.user.id;
};
const read=async(owner)=>{
  if(await actor()!==owner)throw err('Sign in again to resume registration.');
  const {data,error}=await supabase.rpc('provision_console_organization',{p_payload:{action:'read_registration_draft'}});
  if(error||!data?.status||await actor()!==owner)throw err('We could not restore your saved registration. Try again.');
  return data;
};
export async function loadRegistrationDraft(owner){
  const receipt=await read(owner);
  if(receipt.status==='none'||receipt.status==='not_eligible')return null;
  if(receipt.status!=='saved')throw err('Check your registration status before starting again.');
  return {...receipt,actorId:owner,documentItems:receipt.documents.map(doc=>({
    storagePath:doc.storagePath,documentType:doc.documentType,
    // Metadata only: never download or cache file bytes merely to render the list.
    file:{name:doc.originalName,type:doc.mimeType,size:doc.sizeBytes,lastModified:0}
  }))};
}
export async function saveRegistrationDraft(owner,step,card,form){
  if(await actor()!==owner)throw err('Sign in again to save registration.');
  if(!Number.isInteger(step)||step<1||step>3||!Number.isInteger(card)||card<0||card>3||!Array.isArray(form.documents)||form.documents.length>3)throw err();
  const pathPrefix='onboarding/'+owner+'/drafts/';
  const storage=supabase.storage.from(BUCKET);
  const documents=[];
  for(const item of form.documents){
    const file=item.file;
    if(evidenceFileError(file))throw err('Use PDF, JPG, or PNG files up to 10 MB each.');
    let path=item.storagePath;
    if(path){
      if(!path.startsWith(pathPrefix+'files/'))throw err('A selected document belongs to a different registration.');
    }else{
      // Same immutable path on retry. No blind duplicate upload after uncertain response.
      let upload=fileUploads.get(file);
      if(!upload||upload.owner!==owner){upload={owner,path:pathPrefix+'files/'+id()+'.'+extensions[file.type],complete:false};fileUploads.set(file,upload);}
      path=upload.path;
      if(!upload.complete){
        let response;
        try {response=await storage.upload(path,file,{cacheControl:'0',contentType:file.type,upsert:false});}catch{}
        if(!response||response.error){
          const info=await storage.info(path);
          if(info.error||info.data?.size!==file.size||info.data?.contentType!==file.type)throw err('A document could not be saved. Try again.');
        }
        upload.complete=true;
      }
    }
    documents.push({storagePath:path,documentType:item.documentType||'other',originalName:file.name,mimeType:file.type,sizeBytes:file.size});
  }
  if(await actor()!==owner)throw err('Sign in again to save registration.');
  const registrationDraft={saveId:id(),step,card,form:sanitizeRegistrationForm(form),documents};
  // Only this tiny manifest is mutable; document objects stay immutable. Server
  // metadata is the authoritative snapshot, confirmed through the canonical RPC.
  let result;
  try {result=await storage.upload(pathPrefix+'current.json',new Blob(['{}'],{type:'application/json'}),{
    contentType:'application/json',cacheControl:'0',upsert:true,metadata:{registrationDraft}
  });}catch{}
  // Even a lost upload response can be reconciled by reading the exact save UUID.
  const receipt=await read(owner);
  if(receipt.status!=='saved'||receipt.saveId!==registrationDraft.saveId
    ||receipt.step!==step||receipt.card!==card||!equal(receipt.form,registrationDraft.form)
    ||!equal(receipt.documents,documents))throw err(result?.error?'Your progress could not be saved. Try again.':'Your saved progress changed. Try saving again.');
  return {...receipt,actorId:owner};
}
// Deliberate discard only. Manifest first prevents racing final submit. If its
// deletion is denied (already linked), don't remove any referenced file.
export async function discardRegistrationDraft(owner){
  const receipt=await read(owner);
  if(receipt.status!=='saved')throw err('Check your registration status before discarding.');
  const storage=supabase.storage.from(BUCKET);
  const marker='onboarding/'+owner+'/drafts/current.json';
  const result=await storage.remove([marker]);
  if(result.error||!result.data?.some(item=>item.name===marker||item.name==='current.json'))throw err('Your saved progress could not be discarded.');
  if(await actor()!==owner)throw err('Sign in again.');
  if(receipt.documents.length){
    const removed=await storage.remove(receipt.documents.map(doc=>doc.storagePath));
    if(removed.error)throw err('Your registration was discarded, but we could not remove its saved files.');
  }
  return true;
}
