import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import { NetworkMapSheet } from './NetworkMapSheet';
import { buildNetworkMapModel, rankNetworkShortcuts } from './networkMapModel';
jest.mock('../MapRecordOverview',()=>({MapRecordIdentity:({marker})=><span>{marker.data.name}</span>}));
jest.mock('../MapRecordLink',()=>({MapRecordLink:()=>null}));
const hospitals=[{id:'h1',name:'Facility A'}];
const emergencies=[{id:'r1',name:'Request A',patient_name:'Request A',hospital_id:'h1',status:'pending_approval'}];
const state={hospitals:{ready:true,partial:false},emergencies:{ready:true,partial:false}};
const run=(network,assert)=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'),root=createRoot(host),select=jest.fn();
 try{
  act(()=>root.render(<NetworkMapSheet network={network} select={select}/>));
  const click=label=>act(()=>[...host.querySelectorAll('button')].find(b=>b.textContent.includes(label)||b.getAttribute('aria-label')===label).click());
  assert(host,select,click);
 }finally{act(()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
};
test('network first paint discloses attention queue and services without exposing every record',()=>run(buildNetworkMapModel({hospitals,emergencies,sourceState:state}),(host,select,click)=>{
 expect(host.textContent).not.toContain('Request A');
 expect(host.textContent).toContain('1 facility · 1 active request');
 click('Needs attention');click('Request A');
 expect(select).toHaveBeenCalledWith({type:'emergency',data:emergencies[0]});
 click('Back to previous map sheet');click('Browse services');click('Facilities');click('Facility A');
 expect(select).toHaveBeenCalledWith({type:'hospital',data:hospitals[0]});
}));
test('incomplete source reports uncertainty rather than an empty authoritative network',()=>run(buildNetworkMapModel({hospitals,sourceState:{hospitals:state.hospitals,emergencies:{ready:false}}}),host=>{
 expect(host.textContent).toContain('Partial or unavailable live counts');
}));

test('visibility buttons do not select or zoom and row tap does not change visibility',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'),root=createRoot(host),select=jest.fn(),changeVisibility=jest.fn();
 const units=[{id:'u1',name:'Demo Unit',lat:6.5,lng:3.5}];
 const network=buildNetworkMapModel({hospitals,emergencies,sourceState:state});
 try {
  act(()=>root.render(<NetworkMapSheet network={network} select={select} units={units} changeVisibility={changeVisibility}/>));
  const click=label=>act(()=>[...host.querySelectorAll('button')].find(b=>b.textContent===label||b.getAttribute('aria-label')===label).click());
  act(()=>[...host.querySelectorAll('button')].find(b=>b.textContent.includes('Browse services')).click());
  click('Ambulances visibility');
  expect(changeVisibility).toHaveBeenCalledWith([{type:'ambulance',data:units[0]}],true,'fleet');
  expect(select).not.toHaveBeenCalled();
  click('Ambulances');
  click('Demo Unit visibility');
  expect(changeVisibility).toHaveBeenLastCalledWith([{type:'ambulance',data:units[0]}],true,undefined);
  expect(select).not.toHaveBeenCalled();
  click('Demo Unit');
  expect(select).toHaveBeenCalledWith({type:'ambulance',data:units[0]});
  expect(changeVisibility).toHaveBeenCalledTimes(2);
 }finally{act(()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('dispatcher gets direct fleet controls while clinical providers get care-only first paint',()=>{
 run(buildNetworkMapModel({hospitals,emergencies,sourceState:state,role:'dispatcher'}),host=>{
  expect(host.textContent).toContain('Ambulances');
  expect(host.textContent).toContain('Ambulance calls');
 });
 run(buildNetworkMapModel({hospitals,emergencies,sourceState:state,role:'provider'}),host=>{
  expect(host.textContent).toContain('Bed requests');
  expect(host.textContent).not.toContain('Needs attention');
  expect(host.textContent).not.toContain('Browse services');
 });
});

test('compact Map opens on its information; facility opens Middle, expands and restores prior browsing detent',()=>{
 globalThis.IS_REACT_ACT_ENVIRONMENT=true;
 const host=document.createElement('div'),root=createRoot(host),network=buildNetworkMapModel({hospitals,emergencies,sourceState:state});
 const render=marker=>act(()=>root.render(<NetworkMapSheet compactBrowse network={network} selectedMarker={marker} select={render}/>));
 const sheet=()=>host.querySelector('[data-app-map-sheet]');
 try{
  render(null);
  expect(host.querySelectorAll('[data-map-browse-orb]')).toHaveLength(0);
  expect(host.textContent).not.toContain('Facility A');
  expect(host.querySelector('[data-map-orb-emphasis="attention"]').textContent).toContain('Attention');
  expect(sheet().dataset.detent).toBe('half');
  expect(host.querySelectorAll('[data-map-shortcut]').length).toBeGreaterThan(1);
  act(()=>host.querySelector('[data-map-stage-target="facilities"]').click());
  act(()=>host.querySelector('[data-map-stage-target="facility:h1"]').click());
  expect(sheet().dataset.detent).toBe('half');
  expect(host.textContent).not.toContain('Request A');
  act(()=>[...host.querySelectorAll('button')].find(b=>b.textContent.includes('View facility requests')).click());
  expect(sheet().dataset.detent).toBe('expanded');
  expect(host.textContent).toContain('Request A');
  act(()=>host.querySelector('[aria-label="Back to previous map sheet"]').click());
  expect(sheet().dataset.detent).toBe('half');
  expect(host.textContent).toContain('Facility A');
 }finally{act(()=>root.unmount());delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('urgency drives presentation without inventing issues or widening role scope',()=>{
 const data=[{...emergencies[0],service_type:'ambulance'},{id:'b1',status:'arrived',service_type:'bed'}];
 const ranked=rankNetworkShortcuts(buildNetworkMapModel({hospitals,emergencies:data,sourceState:state}));
 expect(ranked[0]).toEqual({target:'need',emphasis:'attention',count:1});
 expect(ranked[1]).toEqual({target:'rides',emphasis:'high'});
 expect(ranked.at(-1)).toEqual({target:'fleet',emphasis:'quiet'});
 const provider=rankNetworkShortcuts(buildNetworkMapModel({hospitals,emergencies:data,sourceState:state,role:'provider'}));
 expect(provider.map(x=>x.target)).toEqual(['rides','beds','facilities']);
 const unknown=rankNetworkShortcuts(buildNetworkMapModel({hospitals,emergencies:data,sourceState:{hospitals:state.hospitals}}));
 expect(unknown.some(x=>x.emphasis==='attention')).toBe(false);
 expect(unknown.at(-1)).toEqual({target:'need',emphasis:'quiet'});
});
