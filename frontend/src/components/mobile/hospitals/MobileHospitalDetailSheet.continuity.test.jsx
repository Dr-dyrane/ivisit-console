import React,{act,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {MobileHospitalDetailSheet} from './MobileHospitalDetailSheet';

jest.mock('../../ui/button',()=>({Button:({children,variant,size,...props})=><button {...props}>{children}</button>}));
jest.mock('../MobileDetailSheet',()=>{const React=require('react');return {MobileDetailSheet:({isOpen,onClose,primary,secondary,workflow,workflowActive})=>isOpen?<div data-test-modal><button onClick={onClose}>Close details</button>{workflowActive?workflow:<button onClick={primary.onClick}>{primary.label}</button>}{secondary&&<button onClick={secondary.onClick}>{secondary.label}</button>}</div>:null};});

const facility={id:'h1',name:'Northside Hospital',status:'available',available_beds:4,total_beds:12};

test('controlled hospital sheet retains selected facility while management navigates and returns, with no detached Edit shortcut',async()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const Harness=()=>{
    const [active,setActive]=useState(facility),[stage,setStage]=useState('summary');
    return <MobileHospitalDetailSheet controlled activeHospital={active} setActiveHospital={setActive} canManage onView={()=>setStage('manage')} workflowActive={stage!=='summary'} workflow={<><button onClick={()=>setStage('beds')}>Beds</button><button onClick={()=>setStage('summary')}>Back to summary</button><p>{stage}</p></>}/>;
  };
  const click=async label=>{const b=[...host.querySelectorAll('button')].find(x=>x.textContent===label);expect(b).toBeTruthy();await act(async()=>b.click());};
  try{
    await act(async()=>root.render(<Harness/>));const sheet=host.querySelector('[data-test-modal]');
    expect(host.textContent).toContain('Manage hospital');expect(host.textContent).not.toContain('Edit facility');
    await click('Manage hospital');expect(host.querySelector('[data-test-modal]')).toBe(sheet);
    await click('Beds');expect(host.querySelector('[data-test-modal]')).toBe(sheet);expect(host.textContent).toContain('beds');
    await click('Close details');expect(host.querySelector('[data-test-modal]')).toBe(sheet);
    await click('Back to summary');expect(host.querySelector('[data-test-modal]')).toBe(sheet);expect(host.textContent).toContain('Manage hospital');
    await click('Close details');expect(host.querySelector('[data-test-modal]')).toBeNull();
  }finally{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
