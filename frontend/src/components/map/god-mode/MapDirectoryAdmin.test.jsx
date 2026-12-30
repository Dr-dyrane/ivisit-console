import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {NetworkMapSheet} from './NetworkMapSheet';
import {buildNetworkMapModel} from './networkMapModel';
import {readMapDirectoryPage,readMapDirectoryRecord} from '../../../services/mapDirectoryReads';
jest.mock('../../../services/mapDirectoryReads',()=>({readMapDirectoryPage:jest.fn(),readMapDirectoryRecord:jest.fn()}));
jest.mock('../MapRecordLink',()=>({MapRecordLink:()=>null}));
const record={id:'00000000-1111-4000-8000-000000001001',name:'Same Hospital',display_id:'HSP-1001',address:'Other district',status:'available'};
const decoy={id:'00000000-1111-4000-8000-000000001002',name:'Same Hospital',display_id:'HSP-1002',address:'Different district'};
const stage='facilities';
function setup(role='admin'){
 const host=document.body.appendChild(document.createElement('div')),root=createRoot(host),select=jest.fn(),eye=jest.fn();
 const render=(scopeRole)=>act(()=>root.render(<NetworkMapSheet key={scopeRole} compactBrowse network={buildNetworkMapModel({role:scopeRole,scopeKey:scopeRole,directoryActorId:'admin-fixture',hospitals:[decoy],sourceState:{hospitals:{ready:true,partial:true}}})} select={select} changeVisibility={eye}/>));
 render(role);
 const click=q=>act(()=>host.querySelector(q).click());
 return {host,select,eye,render,click,dispose:()=>{act(()=>root.unmount());host.remove();}};
}
function query(input,text){
 const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
 act(()=>{setter.call(input,text);input.dispatchEvent(new Event('input',{bubbles:true}));});
 act(()=>jest.advanceTimersByTime(300));
}
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;jest.useFakeTimers();jest.clearAllMocks();});
afterEach(()=>{delete globalThis.IS_REACT_ACT_ENVIRONMENT;jest.useRealTimers();});
test('admin exact out-of-snapshot match opens freshly authorized local detail, Back restores focus without map mutations',async()=>{
 readMapDirectoryPage.mockImplementation(({search})=>Promise.resolve({rows:search==='HSP-1001'?[record]:[decoy,record],nextOffset:null}));
 readMapDirectoryRecord.mockResolvedValue(record);
 const w=setup();
 try{
  w.click('[data-map-stage-target="facilities"]');
  await act(async()=>w.host.querySelector('input').focus());
  query(w.host.querySelector('input'),'HSP-1001');
  await act(async()=>{});
  expect(w.host.querySelectorAll('[data-map-directory-result]')).toHaveLength(1);
  const target='[data-map-stage-target="facility:'+record.id+'"]';
  expect(w.host.querySelector(target).textContent).toBe('Same Hospital');
  expect(w.host.querySelector(target).querySelector('[data-orb-status]').dataset.orbStatus).toBe('available');
  w.click(target);await act(async()=>{});
  expect(readMapDirectoryRecord).toHaveBeenCalledWith(expect.objectContaining({stage,id:record.id}));
  expect(w.host.querySelector('[data-map-directory-detail]').dataset.mapDirectoryDetail).toBe(record.id);
  expect(w.select).not.toHaveBeenCalled();expect(w.eye).not.toHaveBeenCalled();
  w.click('[aria-label="Back to previous map sheet"]');
  expect(w.host.querySelector('input').value).toBe('HSP-1001');
  expect(document.activeElement).toBe(w.host.querySelector(target));
 }finally{w.dispose();}
});
test('admin page read is cancelled on role change; non-admin remains loaded only',async()=>{
 let resolve;
 readMapDirectoryPage.mockImplementation(()=>new Promise(r=>{resolve=r;}));
 const w=setup();
 try{
  w.click('[data-map-stage-target="facilities"]');
  act(()=>w.host.querySelector('input').focus());
  const request=readMapDirectoryPage.mock.calls[0][0];
  w.render('org_admin');
  await act(async()=>resolve({rows:[record],nextOffset:null}));
  expect(request.signal.aborted).toBe(true);expect(request.isCurrent()).toBe(false);
  expect(w.host.textContent).not.toContain('HSP-1001');
  w.click('[data-map-stage-target="facilities"]');
  act(()=>w.host.querySelector('input').focus());
  expect(readMapDirectoryPage).toHaveBeenCalledTimes(1);
  expect(w.host.textContent).toContain('Coverage incomplete');
 }finally{w.dispose();}
});
test('admin query replaces pages; offset grows by server cursor and old response is discarded',async()=>{
 let resolveOld;
 readMapDirectoryPage.mockImplementation(({search,offset})=>search?Promise.resolve({rows:[record],nextOffset:null}):
   offset?new Promise(resolve=>{resolveOld=resolve;}):Promise.resolve({rows:[decoy],nextOffset:20}));
 const w=setup();
 try{
  w.click('[data-map-stage-target="facilities"]');
  const more=()=>act(()=>[...w.host.querySelectorAll('button')].find(b=>b.textContent==='Load more').click());
  await act(async()=>more());more();
  expect(readMapDirectoryPage.mock.calls.at(-1)[0].offset).toBe(20);
  query(w.host.querySelector('input'),'HSP-1001');
  await act(async()=>resolveOld({rows:[decoy],nextOffset:null}));
  expect(w.host.querySelector('[data-map-stage-target="facility:'+record.id+'"]').textContent).toBe('Same Hospital');
  expect(w.host.textContent).not.toContain('HSP-1002');
 }finally{w.dispose();}
});
