import React,{act} from 'react';
jest.mock('../MapSelectedDirectoryRecord',()=>({
  MapSelectedDirectoryRecord: ({row}) => <section data-canonical-directory={row.id}>{row.name||row.call_sign}</section>,
}));
import {createRoot} from 'react-dom/client';
import {NetworkMapSheet} from './NetworkMapSheet';
import {buildNetworkMapModel} from './networkMapModel';
import {searchMapDirectory} from './mapSheetDirectory';
jest.mock('../MapRecordLink',()=>({MapRecordLink:()=>null}));
const facilities=Array.from({length:1000},(_,i)=>({id:'f'+i,name:i===999?'Hospital Álamo':'Hospital '+i,display_id:'H-'+i,latitude:6.5,longitude:3.5}));
const fleet=Array.from({length:274},(_,i)=>({id:'a'+i,name:'Unit '+i,call_sign:'U-'+i,latitude:6.5,longitude:3.5}));
const states={hospitals:{ready:true,partial:true,total:1181},ambulances:{ready:true,partial:false,total:274},emergencies:{ready:true,partial:false}};
function setup(state=states){
 const host=document.body.appendChild(document.createElement('div')),root=createRoot(host);
 const selected=jest.fn(),eye=jest.fn();
 const net=buildNetworkMapModel({hospitals:facilities,sourceState:state});
 const render=(selectedMarker)=>act(()=>root.render(<NetworkMapSheet compactBrowse network={net} units={fleet} changeVisibility={eye} selectedMarker={selectedMarker} select={marker=>{selected(marker);render(marker)}}/>));
 render(null);
 return {host,render,selected,eye,dispose:()=>{act(()=>root.unmount());host.remove();},
 click:(selector)=>act(()=>host.querySelector(selector).click()),
 tap:(label)=>act(()=>[...host.querySelectorAll('button')].find(x=>x.textContent===label).click()),
 rows:()=>[...host.querySelectorAll('[data-map-directory-result]')],
 detent:()=>host.querySelector('[data-app-map-sheet]').dataset.detent};
}
function type(input,text){
 const setter=Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set;
 act(()=>{setter.call(input,text);input.dispatchEvent(new Event('input',{bubbles:true}));});
 act(()=>jest.advanceTimersByTime(300));
}
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;jest.useFakeTimers();});
afterEach(()=>{delete globalThis.IS_REACT_ACT_ENVIRONMENT;jest.useRealTimers();});
test.each([['facilities','Search facilities'],['fleet','Search fleet']])('%s initially shows four, Load more opens expanded bounded next page without search focus', (kind,label)=>{
 const w=setup();
 try{
  w.click('[data-map-stage-target="'+kind+'"]');
  expect(w.rows()).toHaveLength(4);expect(w.detent()).toBe('half');
  w.tap('Load more');
  expect(w.rows()).toHaveLength(12);expect(w.detent()).toBe('expanded');
  expect(document.activeElement).not.toBe(w.host.querySelector('[aria-label="'+label+'"]'));
  expect(document.activeElement).toBe(w.rows()[0]);
  w.tap('Previous');expect(w.rows()).toHaveLength(4);
 }finally{w.dispose();}
});
test('focus expands without selecting; finds a facility beyond first page, restores query and focus on Back',()=>{
 const w=setup();
 try{
  w.click('[data-map-stage-target="facilities"]');
  const input=w.host.querySelector('input');
  act(()=>input.focus());expect(w.detent()).toBe('expanded');
  type(input,'alamo H-999');
  expect(w.rows()).toHaveLength(1);expect(w.rows()[0].dataset.mapStageTarget).toBe('facility:f999');
  expect(w.selected).not.toHaveBeenCalled();expect(w.eye).not.toHaveBeenCalled();
  w.click('[data-map-stage-target="facility:f999"]');
  w.click('[aria-label="Back to previous map sheet"]');
  expect(w.host.querySelector('input').value).toBe('alamo H-999');
  expect(w.detent()).toBe('expanded');
  expect(document.activeElement.dataset.mapStageTarget).toBe('facility:f999');
  type(w.host.querySelector('input'),'outside scope');
  expect(w.host.textContent).toContain('No matches in the loaded records.');
 }finally{w.dispose();}
});
test('Fleet partial/failure depends on Fleet coverage, not emergency/facility coverage',()=>{
 const w=setup({...states,ambulances:{ready:false,partial:false}});
 try{w.click('[data-map-stage-target="fleet"]');expect(w.host.textContent).toContain('Updates unavailable · Searching loaded records');}finally{w.dispose();}
});
test('search only matches provided authorized rows; duplicates keep separate IDs',()=>{
 const inside=[{data:{id:'A',name:'Same Facility',display_id:'A-3'}},{data:{id:'B',name:'Same Facility',display_id:'B-3'}}];
 expect(searchMapDirectory(inside,'facilities','same facility').map(x=>x.data.id)).toEqual(['A','B']);
 expect(searchMapDirectory(inside,'facilities','B-3').map(x=>x.data.id)).toEqual(['B']);
 expect(searchMapDirectory(inside,'facilities','Wrong Org Facility')).toEqual([]);
});

// Verified compact request queues intentionally use bounded four-record pages.
// Facility/fleet directory expansion is a separate interaction above.
test.each([['need','ambulance','pending_approval'],['rides','ambulance','in_progress'],['beds','bed','in_progress']])('%s Load more preserves the half-sheet and focuses the next four-record page', (stage,service_type,status)=>{
 const host=document.body.appendChild(document.createElement('div')),root=createRoot(host);
 const emergencies=Array.from({length:30},(_,i)=>({id:'r'+i,patient_name:'Sample '+i,service_type,status}));
 const network=buildNetworkMapModel({emergencies,sourceState:states});
 const select=jest.fn();
 const action=label=>[...host.querySelectorAll('button')].find(x=>x.textContent===label);
 const rows=()=>[...host.querySelectorAll('[data-map-request-row]')].map(row=>row.dataset.mapRequestRow);
 const detent=()=>host.querySelector('[data-app-map-sheet]').dataset.detent;
 const expectPage=start=>{
  expect(rows()).toEqual(emergencies.slice(start,start+4).map(row=>row.id));
  expect(detent()).toBe('half');
 };
 try{
  act(()=>root.render(<NetworkMapSheet compactBrowse network={network} select={select}/>));
  act(()=>host.querySelector('[data-map-stage-target="'+stage+'"]').click());
  expectPage(0);expect(action('Previous')).toBeUndefined();
  expect(host.querySelector('[data-search-editor]')).toBeNull();
  for(let start=4;start<emergencies.length;start+=4){
   expect(action('Load more')).toBeDefined();
   act(()=>action('Load more').click());
   expectPage(start);
   expect(document.activeElement.dataset.mapRequestRow).toBe('r'+start);
  }
  expect(rows()).toEqual(['r28','r29']);expect(action('Load more')).toBeUndefined();
  act(()=>action('Previous').click());expectPage(24);
  expect(document.activeElement.dataset.mapRequestRow).toBe('r24');
  act(()=>action('Load more').click());expectPage(28);
  expect(document.activeElement.dataset.mapRequestRow).toBe('r28');
  expect(action('Load more')).toBeUndefined();
  expect(select).not.toHaveBeenCalled();
 }finally{act(()=>root.unmount());host.remove();}
});
