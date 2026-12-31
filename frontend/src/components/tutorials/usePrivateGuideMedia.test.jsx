import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {usePrivateGuideAssets,usePrivateGuideCatalog} from './usePrivateGuideMedia';
import {downloadGuideAsset,readSupportGuideCatalog,supportGuidesEnabled} from '../../services/supportGuideMedia';
jest.mock('../../services/supportGuideMedia',()=>({downloadGuideAsset:jest.fn(),readSupportGuideCatalog:jest.fn(),supportGuidesEnabled:jest.fn()}));
const scope={actorId:'u',organizationId:'org',role:'org_admin'};
const profile={id:'u',organization_id:'org',role:'org_admin'};
const guide=()=>({scope,row:{id:'console-first-beds',title:'Set up your first beds',duration_ms:34160,video_sha256:'hash',expires_at:new Date(Date.now()+30000).toISOString()}});
let root,container;
beforeEach(()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;jest.clearAllMocks();
 container=document.createElement('div');document.body.appendChild(container);root=createRoot(container);
 URL.createObjectURL=jest.fn(()=> 'blob:local');URL.revokeObjectURL=jest.fn();
 supportGuidesEnabled.mockReturnValue(true);
});
afterEach(()=>{act(()=>root.unmount());container.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
function renderHook(hook,initial){
 const result={current:null};function Harness(props){result.current=hook(props);return null;}
 const render=props=>act(()=>root.render(<Harness {...props}/>));render(initial);return {result,render};
}
async function flush(){await act(async()=>{await Promise.resolve();await Promise.resolve();});}
function deferred(){let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};}
test('metadata only, no guide for ineligible role/denial; scope change invalidates pending result',async()=>{
 const next=deferred();readSupportGuideCatalog.mockReturnValue(next.promise);
 const {result,render}=renderHook(p=>usePrivateGuideCatalog(p.profile,p.enabled),{profile,enabled:true});
 expect(result.current).toBeNull();expect(readSupportGuideCatalog).toHaveBeenCalledWith(scope);expect(downloadGuideAsset).not.toHaveBeenCalled();
 render({profile:{...profile,role:'patient'},enabled:true});next.resolve([guide().row]);await flush();expect(result.current).toBeNull();
});
test('eligible catalog authentic metadata then no visibility after disabled',async()=>{
 readSupportGuideCatalog.mockResolvedValue([guide().row]);
 const {result,render}=renderHook(p=>usePrivateGuideCatalog(p.profile,p.enabled),{profile,enabled:true});
 await flush();expect(result.current[0].title).toBe('Set up your first beds');expect(downloadGuideAsset).not.toHaveBeenCalled();
 render({profile,enabled:false});expect(result.current).toBeNull();
});
test('late video bytes are discarded on Back/cancel before object URLs',async()=>{
 const wait=deferred();downloadGuideAsset.mockReturnValue(wait.promise);const media=guide();
 const {result,render}=renderHook(p=>usePrivateGuideAssets(p.media,['video'],p.enabled),{media,enabled:true});
 expect(result.current.loading).toBe(true);render({media,enabled:false});
 wait.resolve(new Blob(['video']));await flush();expect(URL.createObjectURL).not.toHaveBeenCalled();
});
test('only requested thumbnail is downloaded and object URL revoked on close',async()=>{
 downloadGuideAsset.mockResolvedValue(new Blob(['photo']));const media=guide();
 const {result,render}=renderHook(p=>usePrivateGuideAssets(p.media,['thumbnail'],p.enabled),{media,enabled:true});
 await flush();expect(downloadGuideAsset).toHaveBeenCalledTimes(1);expect(downloadGuideAsset).toHaveBeenCalledWith(scope,media.row,'thumbnail');expect(result.current.urls.thumbnail).toBe('blob:local');
 render({media,enabled:false});expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:local');
});
test('storage denial quiet fallback and no object URLs',async()=>{
 downloadGuideAsset.mockRejectedValue(new Error('denied'));
 const {result}=renderHook(p=>usePrivateGuideAssets(p.media,['video','captions'],true),{media:guide()});
 await flush();expect(result.current.error).toBe(true);expect(URL.createObjectURL).not.toHaveBeenCalled();
});
test('expiry revokes current assets and hides media',async()=>{
 jest.useFakeTimers();try{
  downloadGuideAsset.mockResolvedValue(new Blob(['photo']));const media=guide();
  media.row.expires_at=new Date(Date.now()+1000).toISOString();
  const {result}=renderHook(p=>usePrivateGuideAssets(p.media,['thumbnail'],true),{media});await flush();expect(result.current.urls.thumbnail).toBe('blob:local');
  act(()=>jest.advanceTimersByTime(1001));expect(result.current.error).toBe(true);expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:local');
 }finally{jest.useRealTimers();}
});

test('driver-only catalog and subtype change invalidate pending and cached rows',async()=>{
 const driver={...profile,role:'provider',provider_type:'driver'};
 const mission={...guide().row,id:'console-driver-mission'};
 readSupportGuideCatalog.mockResolvedValue([guide().row,mission]);
 const {result,render}=renderHook(p=>usePrivateGuideCatalog(p.profile,true),{profile:driver});
 await flush();
 expect(result.current.map(entry=>entry.id)).toEqual([mission.id]);
 expect(readSupportGuideCatalog).toHaveBeenCalledWith({...scope,role:'provider',providerType:'driver'});
 render({profile:{...driver,provider_type:'paramedic'}});
 expect(result.current).toBeNull();
});

const driverProfile={...profile,role:'provider',provider_type:'driver'};
const missionRow=()=>({...guide().row,id:'console-driver-mission'});
test('same actor loses library and ready player URLs on an authoritative focus denial, with no stale reopen',async()=>{
 readSupportGuideCatalog.mockResolvedValue([missionRow()]);
 downloadGuideAsset.mockResolvedValue(new Blob(['video']));
 const current=p=>{
   const media=usePrivateGuideCatalog(driverProfile,true,p.open);
   const assets=usePrivateGuideAssets(p.open?media?.[0]?.privateGuide:null,['video']);
   return {media,assets};
 };
 const {result,render}=renderHook(current,{open:true});
 await flush();expect(result.current.assets.urls?.video).toBe('blob:local');
 readSupportGuideCatalog.mockRejectedValue(new Error('Guide unavailable'));
 act(()=>window.dispatchEvent(new Event('focus')));await flush();
 expect(result.current.media).toBeNull();
 expect(result.current.assets.urls).toBeUndefined();
 expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:local');
 render({open:false});await flush();render({open:true});await flush();
 expect(result.current.media).toBeNull();
 expect(downloadGuideAsset).toHaveBeenCalledTimes(1);
});
test('while the sheet is open, periodic denial drops late pending bytes and nothing polls after close',async()=>{
 jest.useFakeTimers();
 try{
  const wait=deferred();readSupportGuideCatalog.mockResolvedValue([missionRow()]);downloadGuideAsset.mockReturnValue(wait.promise);
  const current=p=>{
    const media=usePrivateGuideCatalog(driverProfile,true,p.open);
    return {media,assets:usePrivateGuideAssets(p.open?media?.[0]?.privateGuide:null,['video'])};
  };
  const {result,render}=renderHook(current,{open:true});await flush();expect(downloadGuideAsset).toHaveBeenCalledTimes(1);
  readSupportGuideCatalog.mockResolvedValue([]);
  act(()=>jest.advanceTimersByTime(10000));await flush();expect(result.current.media).toBeNull();
  wait.resolve(new Blob(['late']));await flush();expect(URL.createObjectURL).not.toHaveBeenCalled();
  render({open:false});await flush();
  const checked=readSupportGuideCatalog.mock.calls.length;
  act(()=>jest.advanceTimersByTime(25000));await flush();
  expect(readSupportGuideCatalog).toHaveBeenCalledTimes(checked);
 }finally{jest.useRealTimers();}
});
