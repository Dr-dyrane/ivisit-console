import {downloadGuideAsset,readSupportGuide,readSupportGuideCatalog,validateGuideRow} from './supportGuideMedia';
import {supabase} from '../lib/supabase';
import {getCurrentUser} from './authService';
jest.mock('../lib/supabase',()=>({demoPreviewEnabled:false,supabase:{from:jest.fn(),storage:{from:jest.fn()},auth:{getSession:jest.fn()}}}));
jest.mock('./authService',()=>({getCurrentUser:jest.fn()}));
const hash='4433bd4d35ab476f49bf162865b72a5de0035607e92e36f0804ad20d75f66a35';
const prefix='console/first-beds/'+hash.slice(0,16)+'/';
const row={id:'console-first-beds',surface:'console',topic:'first-beds',version:hash.slice(0,16),video_filename:'iVisit-Console-First-Beds-Final.mp4',title:'Set up your first beds',duration_ms:34160,video_sha256:hash,video_path:prefix+'iVisit-Console-First-Beds-Final.mp4',captions_path:prefix+'captions.en.vtt',poster_path:prefix+'poster.jpg',thumbnail_path:prefix+'thumbnail.jpg',expires_at:'2099-01-01T00:00:00Z'};
const scope={actorId:'u',organizationId:'org',role:'org_admin'};
const actor={id:'u',organization_id:'org',role:'org_admin'};
const download=jest.fn(),maybeSingle=jest.fn();
beforeEach(()=>{
 jest.clearAllMocks();process.env.REACT_APP_IVISIT_SUPPORT_GUIDES_ENABLED='true';
 getCurrentUser.mockResolvedValue(actor);supabase.auth.getSession.mockResolvedValue({data:{session:{user:{id:'u'}}}});
 maybeSingle.mockResolvedValue({data:row});
 const q={select:jest.fn(()=>q),eq:jest.fn(()=>q),order:jest.fn(()=>q),limit:jest.fn().mockResolvedValue({data:[row]}),maybeSingle};supabase.from.mockReturnValue(q);
 supabase.storage.from.mockReturnValue({download});download.mockResolvedValue({data:new Blob(['photo'],{type:'image/jpeg'})});
});
afterEach(()=>delete process.env.REACT_APP_IVISIT_SUPPORT_GUIDES_ENABLED);
it('metadata read is scoped, exact ID and never downloads/signed URLs',async()=>{
 expect(await readSupportGuide(scope,row)).toEqual(row);expect(supabase.from).toHaveBeenCalledWith('support_guide_media');expect(supabase.from().eq).toHaveBeenCalledWith('id','console-first-beds');expect(supabase.from().eq).toHaveBeenCalledWith('version',row.version);expect(download).not.toHaveBeenCalled();
});
it.each([{...actor,id:'other'},{...actor,organization_id:'other'},{...actor,role:'patient'},null])('rejects changed/unauthorized actor %p before metadata or storage',async(value)=>{
 getCurrentUser.mockResolvedValue(value);await expect(readSupportGuide(scope,row)).rejects.toThrow('Guide unavailable');expect(supabase.from).not.toHaveBeenCalled();expect(download).not.toHaveBeenCalled();
});
it('optional pilot is disabled without explicit flag',async()=>{delete process.env.REACT_APP_IVISIT_SUPPORT_GUIDES_ENABLED;await expect(readSupportGuide(scope,row)).rejects.toThrow();expect(supabase.from).not.toHaveBeenCalled();});
it.each([{...row,expires_at:null},{...row,expires_at:'2020-01-01'},{...row,id:'private-review-cut'},{...row,video_path:'https://example.invalid/video.mp4'},{...row,poster_path:prefix+'../poster.jpg'}])('fails closed for malformed, expired or unrelated catalog record',candidate=>expect(validateGuideRow(candidate)).toBeNull());
it('downloads only exact requested asset after checking current record',async()=>{
 const blob=await downloadGuideAsset(scope,row,'thumbnail');expect(blob.type).toEqual('image/jpeg');expect(supabase.storage.from).toHaveBeenCalledWith('support-guides');expect(download).toHaveBeenCalledTimes(1);expect(download).toHaveBeenCalledWith(row.thumbnail_path);
});
it('denies stale version or path and storage refusal without public fallback',async()=>{
 maybeSingle.mockResolvedValue({data:{...row,expires_at:'2098-01-01'}});await expect(downloadGuideAsset(scope,row,'thumbnail')).rejects.toThrow();expect(download).not.toHaveBeenCalled();
 maybeSingle.mockResolvedValue({data:row});download.mockResolvedValue({error:{message:'sensitive error'}});await expect(downloadGuideAsset(scope,row,'thumbnail')).rejects.toThrow(/^Guide unavailable$/);expect(download).toHaveBeenCalledTimes(1);
});
it('rejects storage MIME mismatch',async()=>{download.mockResolvedValue({data:new Blob(['bad'],{type:'text/html'})});await expect(downloadGuideAsset(scope,row,'thumbnail')).rejects.toThrow();});
it('no catalog row means no guide',async()=>{maybeSingle.mockResolvedValue({data:null});expect(await readSupportGuide(scope,row)).toBeNull();await expect(downloadGuideAsset(scope,row,'video')).rejects.toThrow();expect(download).not.toHaveBeenCalled();});
it('video is content-verified before URL ownership can receive any bytes',async()=>{
 const old=Object.getOwnPropertyDescriptor(globalThis,'crypto');
 const digest=jest.fn().mockResolvedValue(Uint8Array.from(hash.match(/../g).map(h=>parseInt(h,16))).buffer);
 Object.defineProperty(globalThis,'crypto',{configurable:true,value:{subtle:{digest}}});
 try{
   const video=new Blob(['video'],{type:'video/mp4'});
   video.arrayBuffer=jest.fn().mockResolvedValue(new ArrayBuffer(5));
   download.mockResolvedValue({data:video});
   expect(await downloadGuideAsset(scope,row,'video')).toBe(video);
   expect(digest).toHaveBeenCalledWith('SHA-256',expect.any(ArrayBuffer));
   digest.mockResolvedValue(new Uint8Array(32).buffer);
   await expect(downloadGuideAsset(scope,row,'video')).rejects.toThrow('Guide unavailable');
 }finally{if(old)Object.defineProperty(globalThis,'crypto',old);else delete globalThis.crypto;}
});

it('lists all current Console entries from the RLS catalog and validates independent version paths',async()=>{
 const version='abcdef1234567890',p='console/new-lesson/'+version+'/';
 const next={...row,id:'console-new-lesson',topic:'new-lesson',version,video_filename:'New.mp4',video_path:p+'New.mp4',poster_path:p+'poster.jpg',thumbnail_path:p+'thumbnail.jpg',captions_path:p+'captions.en.vtt'};
 supabase.from().limit.mockResolvedValue({data:[row,next,{...next,surface:'app'}]});
 expect(await readSupportGuideCatalog(scope)).toEqual([row,next]);expect(supabase.from().eq).toHaveBeenCalledWith('surface','console');expect(download).not.toHaveBeenCalled();
});

const driverScope={...scope,role:'provider',providerType:'driver'};
const driverActor={...actor,role:'provider',provider_type:'driver'};
const driverRow=Object.fromEntries(Object.entries({...row,id:'console-driver-mission',topic:'driver-mission'}).map(([k,v])=>[k,typeof v==='string'?v.replace('/first-beds/','/driver-mission/'):v]));
it('queries and downloads only exact mission episode for a revalidated driver identity',async()=>{
 getCurrentUser.mockResolvedValue(driverActor);
 supabase.from().limit.mockResolvedValue({data:[row,driverRow]});
 expect(await readSupportGuideCatalog(driverScope)).toEqual([driverRow]);
 expect(supabase.from().eq).toHaveBeenCalledWith('id','console-driver-mission');
 await expect(readSupportGuide(driverScope,row)).rejects.toThrow('Guide unavailable');
});
it.each([null,'paramedic','doctor','ambulance'])('rejects a stale or forged driver scope after subtype change to %p',async(provider_type)=>{
 getCurrentUser.mockResolvedValue({...driverActor,provider_type});
 await expect(readSupportGuideCatalog(driverScope)).rejects.toThrow('Guide unavailable');
 await expect(downloadGuideAsset(driverScope,driverRow,'thumbnail')).rejects.toThrow('Guide unavailable');
 expect(supabase.from).not.toHaveBeenCalled();expect(download).not.toHaveBeenCalled();
});
it('does not permit admin to read driver media even when a row is already known',async()=>{
 await expect(readSupportGuide(scope,driverRow)).rejects.toThrow('Guide unavailable');
 expect(supabase.from).not.toHaveBeenCalled();
});

it('uses canonical private SDK downloads and denies an in-flight change to the same actor’s subtype',async()=>{
 getCurrentUser.mockResolvedValue(driverActor);
 maybeSingle.mockResolvedValue({data:driverRow});
 const thumbnail=new Blob(['driver'],{type:'image/jpeg'});
 expect(await downloadGuideAsset(driverScope,driverRow,'thumbnail')).toBeInstanceOf(Blob);
 expect(download).toHaveBeenCalledWith(driverRow.thumbnail_path);
 let captured,finish;
 const started=new Promise(resolve=>{captured=resolve;});
 download.mockImplementationOnce(()=>{captured();return new Promise(resolve=>{finish=resolve;});});
 const pending=downloadGuideAsset(driverScope,driverRow,'thumbnail');
 await started;
 getCurrentUser.mockResolvedValue({...driverActor,provider_type:'paramedic'});
 finish({data:thumbnail});
 await expect(pending).rejects.toThrow('Guide unavailable');
 await expect(downloadGuideAsset(driverScope,driverRow,'thumbnail')).rejects.toThrow('Guide unavailable');
 expect(download).toHaveBeenCalledTimes(2);
});
