import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MobileMapDetailSheet} from './MobileMapDetailSheet';
jest.mock('../../map/MapRecordLink',()=>({MapRecordLink:()=>null}));
jest.mock('../../../features/copilot',()=>({CopilotActionButton:()=>null}));
jest.mock('../../../features/copilot/finalDomainRequests',()=>({createMapRecordRequest:()=>null}));
jest.mock('../../ui/LocationCell',()=>({LocationCell:()=>null}));
const selectedMarker={type:'emergency',data:{id:'synthetic-request',status:'in_progress',service_type:'ambulance',payment_status:'completed',patient:{full_name:'Sample Patient'}}};
const run=(flags,assert)=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const dispatch=jest.fn(),complete=jest.fn();
  try{act(()=>root.render(<MobileMapDetailSheet controller={{selectedMarker,canManageRequests:false,canCompleteFromMap:false,emergencyActionState:{canDispatch:true},handleDispatch:dispatch,handleComplete:complete,...flags}} setSelectedMarker={jest.fn()}/>));
    assert(host,dispatch,complete);
  }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
};
test('read-only actor sees identity but no command or Save',()=>run({},host=>{
  expect(host.textContent).toContain('Sample Patient');
  expect(host.textContent).not.toMatch(/Offer responder|Close request|Save/);
}));
test('authorized dispatcher sees only eligible send action',()=>run({canManageRequests:true},(host,dispatch,complete)=>{
  const send=[...host.querySelectorAll('button')].find(b=>b.textContent==='Offer responder');
  expect(send).toBeTruthy();expect(host.textContent).not.toContain('Close request');
  act(()=>send.click());expect(dispatch).toHaveBeenCalledTimes(1);expect(complete).not.toHaveBeenCalled();
}));
test('authorized bed closure is state gated and never exposes send',()=>run({canManageRequests:true,emergencyActionState:{canDispatch:false},canCompleteFromMap:true,confirmClose:true},(host,dispatch,complete)=>{
  const close=[...host.querySelectorAll('button')].find(b=>b.textContent==='Confirm close');
  expect(close).toBeTruthy();expect(host.textContent).not.toContain('Offer responder');
  act(()=>close.click());expect(complete).toHaveBeenCalledTimes(1);expect(dispatch).not.toHaveBeenCalled();
}));

test('map focus collapses the selected record without closing it; detail unfolds separately',()=>run({},host=>{
  const sheet=host.querySelector('[data-app-map-sheet]');
  const press=name=>act(()=>host.querySelector('button[aria-label="'+name+'"]').click());
  expect(sheet.dataset.detent).toBe('half');
  press('Show more map');
  expect(sheet.dataset.detent).toBe('collapsed');
  expect(host.textContent).toContain('Sample Patient');
  expect(host.querySelector('button[aria-label="Back to map list"]')).toBeTruthy();
  expect(host.textContent).not.toContain('View details');
  press('Show more details');
  expect(sheet.dataset.detent).toBe('half');
  act(()=>host.querySelector('.map-record-more').click());
  expect(sheet.dataset.detent).toBe('expanded');
  expect(host.textContent).toContain('Sample Patient');
  press('Show more map');
  expect(sheet.dataset.detent).toBe('half');
}));
