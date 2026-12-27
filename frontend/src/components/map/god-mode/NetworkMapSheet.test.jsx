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
