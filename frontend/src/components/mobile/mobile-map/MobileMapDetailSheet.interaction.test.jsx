import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MobileMapDetailSheet} from './MobileMapDetailSheet';
jest.mock('../../map/MapSelectedRequest',()=>({
  MapSelectedRequest: ({requestId,onPendingChange}) => <button data-selected-request={requestId}
    onClick={()=>onPendingChange(true)}>Begin canonical command</button>,
}));
jest.mock('../../map/MapSelectedDirectoryRecord',()=>({
  MapSelectedDirectoryRecord: ({type,row}) => <div data-record={type+':'+row.id}>{row.call_sign||row.name}</div>,
}));
jest.mock('../../map/MapRecordLink',()=>({MapRecordLink:()=>null}));
jest.mock('../../../features/copilot',()=>({CopilotActionButton:()=>null}));
jest.mock('../../../features/copilot/finalDomainRequests',()=>({createMapRecordRequest:()=>null}));
jest.mock('../../ui/LocationCell',()=>({LocationCell:()=>null}));

const selectedMarker={type:'emergency',data:{id:'synthetic-request',status:'in_progress',service_type:'ambulance',payment_status:'completed',patient:{full_name:'Sample Patient'}}};
const run=(marker,assert)=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const close=jest.fn();
  try{
    act(()=>root.render(<MobileMapDetailSheet controller={{selectedMarker:marker}} setSelectedMarker={close}/>));
    assert(host,close);
  }finally{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
};

test('selected request reuses canonical commands, keeps one Map scrollport and disables Back while writing',()=>run(selectedMarker,(host,close)=>{
  const body=host.querySelector('[data-selected-request]');
  expect(body.dataset.selectedRequest).toBe('synthetic-request');
  expect(host.querySelectorAll('.app-map-sheet-scroll')).toHaveLength(1);
  expect(host.querySelector('[data-map-record-command]')).toBeNull();
  const back=host.querySelector('[aria-label="Back to map list"]');
  expect(back.disabled).toBe(false);
  act(()=>body.click());
  expect(back.disabled).toBe(true);
  act(()=>back.click());
  expect(close).not.toHaveBeenCalled();
}));

test('map focus collapses the selected record without replacing its request body',()=>run(selectedMarker,host=>{
  const sheet=host.querySelector('[data-app-map-sheet]');
  const body=host.querySelector('[data-selected-request]');
  const press=name=>act(()=>host.querySelector('button[aria-label="'+name+'"]').click());
  expect(sheet.dataset.detent).toBe('half');
  press('Show more map');
  expect(sheet.dataset.detent).toBe('collapsed');
  expect(host.textContent).toContain('Sample Patient');
  expect(body.closest('.app-map-sheet-scroll').style.display).toBe('none');
  press('Show more details');
  expect(sheet.dataset.detent).toBe('half');
  expect(body).toBe(host.querySelector('[data-selected-request]'));
  press('Show more details');
  expect(sheet.dataset.detent).toBe('expanded');
  expect(body).toBe(host.querySelector('[data-selected-request]'));
}));

test('selected fleet marker embeds its exact canonical record',()=>run({type:'ambulance',data:{id:'unit-1',call_sign:'A02',status:'available'}},host=>{
  expect(host.querySelector('[data-selected-request]')).toBeNull();
  expect(host.querySelector('[data-record="ambulance:unit-1"]').textContent).toContain('A02');
  expect(host.querySelectorAll('.app-map-sheet-scroll')).toHaveLength(1);
}));
