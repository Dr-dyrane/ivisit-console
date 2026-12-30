import {demoPreviewEnabled} from '../../lib/supabase';
import manifest from './publicOnboardingManifest.json';

const chapters=Object.freeze([
 {id:'console-organization-onboarding',topic:'create-admin-account',chapter:1,cardId:'account',title:'Create your admin account',audience:'anonymous'},
 {id:'console-organization-details',topic:'organization-details',chapter:2,cardId:'type',title:'Add your organization details',audience:'applicant'},
 {id:'console-organization-verification',topic:'organization-verification',chapter:3,cardId:'summary',title:'Prepare your verification documents',audience:'applicant'},
]);
const files=Object.freeze({src:'video.mp4',captions:'captions.en.vtt',poster:'poster.jpg',thumbnail:'thumbnail.jpg'});
const hash=value=>/^[a-f0-9]{64}$/.test(value||'');
const durationLabel=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0');

const PUBLIC_BUCKET='support-onboarding-public';
const mime={src:'video/mp4',captions:'text/vtt',poster:'image/jpeg',thumbnail:'image/jpeg'};
export function buildPublicOnboardingCatalog(input,expectedOrigin){
 const empty=()=>[];
 if(!expectedOrigin||!Array.isArray(input)||input.length!==chapters.length)return empty();
 let origin;
 try{origin=new URL(expectedOrigin);}catch{return empty();}
 if(origin.protocol!=='https:'||origin.origin!==expectedOrigin)return empty();
 const result=chapters.map(chapter=>{
   const row=input.find(entry=>entry?.topic===chapter.topic);
   if(!row||row.id!==chapter.id||row.title!==chapter.title||row.surface!=='console'||
     row.role!=='public'||row.series!=='Onboarding'||row.batch_order!==chapter.chapter||row.bucket!==PUBLIC_BUCKET||
     !/^[a-f0-9]{16}$/.test(row.version||'')||
     !Number.isInteger(row.duration_ms)||row.duration_ms<1000||row.duration_ms>65000||
     !Array.isArray(row.assets)||row.assets.length!==Object.keys(files).length)return null;
   const folder='console/'+chapter.topic+'/'+row.version+'/';
   const assets=Object.entries(files).map(([kind,filename])=>{
     const match=row.assets.find(asset=>asset?.filename===filename);
     if(!match||match.path!==folder+filename||match.mime!==mime[kind]||!hash(match.sha256)||
       (kind==='src'&&!match.sha256.startsWith(row.version))||
       !Number.isInteger(match.bytes)||match.bytes<1||match.bytes>25*1024*1024)return null;
     return [kind,origin.origin+'/storage/v1/object/public/'+PUBLIC_BUCKET+'/'+match.path];
   });
   return assets.every(Boolean)?Object.freeze({...chapter,...Object.fromEntries(assets),group:'Onboarding',duration:durationLabel(row.duration_ms),publicOnboarding:true}):null;
 });
 return result.every(Boolean)?Object.freeze(result):empty();
}
// The flag is set only for an explicitly approved production delivery. Public
// asset access itself is established separately by the exact bucket inventory gate.
const approved=()=>demoPreviewEnabled||process.env.REACT_APP_IVISIT_PUBLIC_ONBOARDING_GUIDES_ENABLED!=='true'
 ? [] : buildPublicOnboardingCatalog(manifest,process.env.REACT_APP_SUPABASE_URL);
const isActive=profile=>Boolean(profile?.id&&profile.is_active!==false&&!profile.staff_departed_at);

export function publicOnboardingChapter({cardId,user,profile,correctionMode,confirmationRequired,busy,reviewEdit},catalog=approved()){
 if(correctionMode||confirmationRequired||busy||reviewEdit)return null;
 const eligible=Boolean(user?.id&&profile?.id===user.id&&isActive(profile)&&!profile.organization_id&&
   ['patient','viewer'].includes(profile.role)&&['pending','skipped'].includes(profile.onboarding_status));
 return catalog.find(entry=>entry.cardId===cardId&&(
  entry.audience==='anonymous'?!user:entry.audience==='applicant'&&eligible
 ))||null;
}
export function publicOnboardingReplays(profile,catalog=approved()){
 return isActive(profile)&&profile.role==='org_admin'&&profile.organization_id?catalog:[];
}
