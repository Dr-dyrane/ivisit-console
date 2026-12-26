import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {HospitalsPanel} from './HospitalsPanel';
import {OPEN_SCOPED_HOSPITAL_FROM_PANEL,openScopedHospitalFromPanel} from '../pages/hospitals/hospitalPanelNavigation';

jest.mock('../mobile/canon/Tap',()=>({TapCard:({children,...props})=><button type="button" {...props}>{children}</button>}));
jest.mock('react-router-dom',()=>({useNavigate:()=>jest.fn()}));
jest.mock('framer-motion',()=>{const React=require('react');const component=tag=>({initial,animate,transition,whileHover,whileTap,...props})=>React.createElement(tag,props);return {motion:{section:component('section'),button:component('button'),div:component('div')}};});

test('selecting a current-list facility opens the exact route record and closes quick actions only if accepted',async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const h1={id:'h1',name:'Northside Hospital',status:'available'},h2={id:'h2',name:'Southside Hospital',status:'busy'};
  let hospitals=[h1,h2],locked=false;const onOpen=jest.fn(),onClose=jest.fn(),onMenuClose=jest.fn();
  const handler=event=>openScopedHospitalFromPanel(event,{hospitals,locked,onOpen});
  window.addEventListener(OPEN_SCOPED_HOSPITAL_FROM_PANEL,handler);window.addEventListener('closeContextPanel',onClose);window.addEventListener('closeMobileMenu',onMenuClose);
  try{
    await act(async()=>root.render(<HospitalsPanel hospitalContext={{recent:[h1,h2],loading:false}}/>));
    const row=host.querySelector('button[aria-label="Open Southside Hospital"]');expect(row).not.toBeNull();
    await act(async()=>row.click());expect(onOpen).toHaveBeenCalledWith(h2);expect(onClose).toHaveBeenCalledTimes(1);expect(onMenuClose).toHaveBeenCalledTimes(1);
    locked=true;await act(async()=>row.click());expect(onOpen).toHaveBeenCalledTimes(1);expect(onClose).toHaveBeenCalledTimes(1);expect(onMenuClose).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain('Finish the current action');
    locked=false;hospitals=[h1];await act(async()=>row.click());expect(onOpen).toHaveBeenCalledTimes(1);expect(onClose).toHaveBeenCalledTimes(1);expect(onMenuClose).toHaveBeenCalledTimes(1);
  }finally{window.removeEventListener(OPEN_SCOPED_HOSPITAL_FROM_PANEL,handler);window.removeEventListener('closeContextPanel',onClose);window.removeEventListener('closeMobileMenu',onMenuClose);await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});

test('creation and approval actions follow explicit scoped capabilities; chooser closes before Add dispatch',async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const order=[];const opened=()=>order.push('add');const closed=()=>order.push('close');
  window.addEventListener('openHospitalModal',opened);window.addEventListener('closeContextPanel',closed);
  try {
    await act(async()=>root.render(<HospitalsPanel hospitalContext={{canAdd:true,canReviewApprovals:true}}/>));
    const add=host.querySelector('button[aria-label="Add hospital"]');
    expect(add).not.toBeNull();expect(host.querySelector('button[aria-label="Approvals"]')).not.toBeNull();
    await act(async()=>add.click());expect(order).toEqual(['close','add']);
    await act(async()=>root.render(<HospitalsPanel hospitalContext={{canAdd:false,canReviewApprovals:true}}/>));
    expect(host.querySelector('button[aria-label="Add hospital"]')).toBeNull();
    expect(host.querySelector('button[aria-label="Approvals"]')).not.toBeNull();
    await act(async()=>root.render(<HospitalsPanel hospitalContext={{canAdd:false,canReviewApprovals:false,focusedHospital:{id:'retired',retired_at:'2026-12-26',phone:'123'}}}/>));
    expect(host.querySelector('button[aria-label="Add hospital"]')).toBeNull();
    expect(host.querySelector('button[aria-label="Approvals"]')).toBeNull();
    expect(host.querySelector('button[aria-label="Call"]').disabled).toBe(true);
  } finally {window.removeEventListener('openHospitalModal',opened);window.removeEventListener('closeContextPanel',closed);await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
