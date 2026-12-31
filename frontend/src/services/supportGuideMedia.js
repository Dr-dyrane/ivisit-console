import {supabase,demoPreviewEnabled} from '../lib/supabase';
import {getCurrentUser} from './authService';
import {DISPATCH_GUIDE_ID,DRIVER_GUIDE_ID,isDriverGuideAudience,isPrivateGuideAudience,isRoleGuide} from '../components/tutorials/guideSeries';

// The catalog and Storage RLS independently authorize every read. This
// client never lists objects, signs URLs, publishes media or grants a role.
export const FIRST_BEDS_ID='console-first-beds';
const BUCKET='support-guides';
const TABLE='support_guide_media';
const PROJECTION='id,surface,topic,version,title,duration_ms,video_filename,video_path,captions_path,poster_path,thumbnail_path,video_sha256,expires_at';
const unavailable=()=>new Error('Guide unavailable');
const validScope=scope=>Boolean(scope?.actorId&&scope?.organizationId&&isPrivateGuideAudience(scope?.role,scope?.providerType));
const expired=(row,now=Date.now())=>!Number.isFinite(Date.parse(row?.expires_at))||Date.parse(row.expires_at)<=now;
const assets={video:{column:'video_path',mime:'video/mp4',max:25*1024*1024},captions:{column:'captions_path',mime:'text/vtt',max:1024*1024},poster:{column:'poster_path',mime:'image/jpeg',max:2*1024*1024},thumbnail:{column:'thumbnail_path',mime:'image/jpeg',max:2*1024*1024}};
const filenames={captions:'captions.en.vtt',poster:'poster.jpg',thumbnail:'thumbnail.jpg'};
export const supportGuidesEnabled=()=>!demoPreviewEnabled&&process.env.REACT_APP_IVISIT_SUPPORT_GUIDES_ENABLED==='true';

export function validateGuideRow(row,now=Date.now()){
 if(row?.surface!=='console'||!row.topic||!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(row.topic)||row.topic.length>80||row.id!==row.surface+'-'+row.topic||
   !/^[a-f0-9]{16,64}$/.test(row.version||'')||!/^[A-Za-z0-9_-]{1,128}\.mp4$/.test(row.video_filename||'')||
   typeof row.title!=='string'||!row.title.trim()||row.title.length>160||
   !Number.isInteger(row.duration_ms)||row.duration_ms<1||row.duration_ms>10*60*1000||
   !/^[a-f0-9]{64}$/.test(row.video_sha256||'')||expired(row,now))return null;
 const prefix=row.surface+'/'+row.topic+'/'+row.version+'/';
 if(!Object.entries(assets).every(([kind,{column}])=>row[column]===prefix+(kind==='video'?row.video_filename:filenames[kind])))return null;
 return {...row};
}
async function authorize(scope){
 if(!supportGuidesEnabled()||!validScope(scope))throw unavailable();
 const actor=await getCurrentUser({force:true,quiet:true});
 if(actor?.id!==scope.actorId||actor.role!==scope.role||actor.organization_id!==scope.organizationId)throw unavailable();
 if(scope.role==='provider'&&!isDriverGuideAudience(actor.role,actor.provider_type))throw unavailable();
 const {data,error}=await supabase.auth.getSession();
 if(error||data?.session?.user?.id!==scope.actorId)throw unavailable();
}
export async function readSupportGuideCatalog(scope){
 await authorize(scope);
 let query=supabase.from(TABLE).select(PROJECTION).eq('surface','console');
 if(scope.role==='dispatcher')query=query.eq('id',DISPATCH_GUIDE_ID);
 if(scope.role==='provider')query=query.eq('id',DRIVER_GUIDE_ID);
 const {data,error}=await query.order('title',{ascending:true}).limit(100);
 if(error)throw unavailable();
 await authorize(scope);
 return (data||[]).map(row=>validateGuideRow(row)).filter(row=>row&&isRoleGuide(scope.role,row.id,scope.providerType));
}
export async function readSupportGuide(scope,expected){
 if(!validateGuideRow(expected)||!isRoleGuide(scope?.role,expected.id,scope?.providerType))throw unavailable();
 await authorize(scope);
 const {data,error}=await supabase.from(TABLE).select(PROJECTION).eq('id',expected.id).eq('version',expected.version).maybeSingle();
 if(error)throw unavailable();
 await authorize(scope);
 const validated=validateGuideRow(data);
 return validated&&isRoleGuide(scope.role,validated.id,scope.providerType)?validated:null;
}
export async function downloadGuideAsset(scope,expected,kind){
 const descriptor=assets[kind];
 const valid=validateGuideRow(expected);
 if(!valid||!descriptor)throw unavailable();
 // Re-read exact live metadata before accessing each private object, including
 // expiry and content version; never use stale catalog state as authority.
 const current=await readSupportGuide(scope,valid);
 if(!current||current.id!==valid.id||current.version!==valid.version||current.video_sha256!==valid.video_sha256||current.expires_at!==valid.expires_at||
   current[descriptor.column]!==valid[descriptor.column])throw unavailable();
 const {data,error}=await supabase.storage.from(BUCKET).download(current[descriptor.column]);
 if(error||!(data instanceof Blob)||!data.size||data.size>descriptor.max||data.type.split(';')[0]!==descriptor.mime)throw unavailable();
 if(kind==='video'){
   if(!globalThis.crypto?.subtle)throw unavailable();
   const digest=await globalThis.crypto.subtle.digest('SHA-256',await data.arrayBuffer());
   if(Array.from(new Uint8Array(digest),byte=>byte.toString(16).padStart(2,'0')).join('')!==current.video_sha256)throw unavailable();
 }
 await authorize(scope);
 if(expired(current))throw unavailable();
 return data;
}
