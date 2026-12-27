import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import { NetworkMapSheet } from './NetworkMapSheet';
import { buildNetworkMapModel } from './networkMapModel';
jest.mock('../MapRecordOverview',()=>({MapRecordIdentity:({marker})=><span>{marker.data.name}</span>}));
jest.mock('../MapRecordLink',()=>({MapRecordLink:()=>null}));
const hospitals=[{id:'h1',name:'Facility A'}];
const emergencies=[{id:'r1',name:'Request A',hospital_id:'h1',status:'pending_approval'}];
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
 click('Back to network');click('Browse services');click('Facilities');click('Facility A');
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
