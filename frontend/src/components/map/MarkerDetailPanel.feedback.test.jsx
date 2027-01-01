import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {MarkerDetailPanel} from './MarkerDetailPanel';

jest.mock('./MapIvi',()=>({useMapIvi:()=>null,MapIviConversation:()=>null}));
jest.mock('./MapSelectedDirectoryRecord',()=>({MapSelectedDirectoryRecord:()=>null}));
jest.mock('./MapSelectedRequest',()=>({MapSelectedRequest:({requestId,onPendingChange})=><div data-selected-request={requestId}>
  <button onClick={()=>onPendingChange(true)}>Begin synthetic command</button>
  <button onClick={()=>onPendingChange(false)}>Settle synthetic command</button>
</div>}));
jest.mock('./MapRecordOverview',()=>({MapRecordIdentity:({children})=>children,MapRecordDisclosure:()=>null}));
jest.mock('./MapRecordLink',()=>({MapRecordLink:()=>null}));

test('desktop exact request stays open and Close is disabled until shared write feedback settles',()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const close=jest.fn();
  const marker={type:'emergency',data:{id:'synthetic-request'}};
  try {
    act(()=>root.render(<MarkerDetailPanel selectedMarker={marker} closeSelectedMarker={close}/>));
    const closeButton=host.querySelector('[aria-label="Close details"]');
    expect(host.querySelector('[data-selected-request]').dataset.selectedRequest).toBe(marker.data.id);
    expect(host.querySelectorAll('[data-map-request-scrollport]')).toHaveLength(1);
    expect(closeButton.disabled).toBe(false);
    act(()=>host.querySelector('[data-selected-request] button').click());
    expect(closeButton.disabled).toBe(true);
    act(()=>closeButton.click());
    expect(close).not.toHaveBeenCalled();
    act(()=>host.querySelector('[data-selected-request] button:nth-child(2)').click());
    expect(closeButton.disabled).toBe(false);
    act(()=>closeButton.click());
    expect(close).toHaveBeenCalledTimes(1);
  } finally {act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
