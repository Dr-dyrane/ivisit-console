import React,{act,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {MobileDetailSheet} from './MobileDetailSheet';
import {WorkflowSheetHeader} from './canon/WorkflowSheetNavigation';

const settle=()=>act(async()=>{await new Promise(resolve=>setTimeout(resolve,60));});
const Harness=({embedded=false,hostScroll=false,initialWorkflow=true,readOnly=false})=>{
  const [step,setStep]=useState('summary');
  return <MobileDetailSheet isOpen title="Summary" embedded={embedded} hostScroll={hostScroll}
    summaryWorkflow workflowActive={initialWorkflow||step!=='summary'} onClose={()=>{}} onWorkflowClose={()=>{}}
    recoverCompactStepFocus={step!=='summary'}
    workflow={<><WorkflowSheetHeader title={step} onBack={step==='summary'?undefined:()=>setStep('summary')}/>
      {step==='summary'?<button key="entry" onClick={()=>setStep('details')}>Enter details</button>:step==='details'?(readOnly?<p key="read">Read-only facts</p>:<button key="next" onClick={()=>setStep('facts')}>Vehicle facts</button>):<input key="input" defaultValue="Retained" aria-label="Draft" autoFocus/>}</>}>
    <button onClick={()=>setStep('details')}>Enter details</button>
  </MobileDetailSheet>;
};

let host,root,previousWidth;
beforeEach(()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  previousWidth=window.innerWidth;window.innerWidth=390;
  host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);
});
afterEach(async()=>{
  await act(async()=>root.unmount());host.remove();window.innerWidth=previousWidth;
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

it.each([true,false])('recovers focus when an opted-in short phone step removes its focused trigger (workflow initially %s)',async initialWorkflow=>{
  await act(async()=>root.render(<Harness initialWorkflow={initialWorkflow}/>));await settle();
  const dialog=document.querySelector('[role="dialog"]');
  const entry=[...dialog.querySelectorAll('button')].find(b=>b.textContent==='Enter details');
  entry.focus();await act(async()=>entry.click());await settle();
  expect(document.querySelector('[role="dialog"]')).toBe(dialog);
  expect(dialog.hasAttribute('data-mobile-stack')).toBe(false);
  // For a read-only step the header provides the next sensible focus target.
  expect(dialog.contains(document.activeElement)).toBe(true);
  if(initialWorkflow)expect(document.activeElement).toBe(dialog.querySelector('[data-sheet-back]'));
  const next=[...dialog.querySelectorAll('button')].find(b=>b.textContent==='Vehicle facts');
  next.focus();await act(async()=>next.click());await settle();
  const draft=dialog.querySelector('input[aria-label="Draft"]');
  expect(document.activeElement).toBe(draft);
  expect(draft.value).toBe('Retained');
});

it('recovers the Back control from a compact summary into read-only information without body controls',async()=>{
  await act(async()=>root.render(<Harness initialWorkflow={false} readOnly/>));await settle();
  const dialog=document.querySelector('[role="dialog"]');
  const entry=[...dialog.querySelectorAll('button')].find(b=>b.textContent==='Enter details');
  entry.focus();await act(async()=>entry.click());await settle();
  expect(dialog.hasAttribute('data-mobile-stack')).toBe(false);
  expect(document.activeElement).toBe(dialog.querySelector('[data-sheet-back]'));
});

it.each([{embedded:true},{hostScroll:true}])('never recovers focus into a nonmodal host %j',async props=>{
  await act(async()=>root.render(<Harness {...props}/>));await settle();
  const entry=[...host.querySelectorAll('button')].find(b=>b.textContent==='Enter details');
  entry.focus();await act(async()=>entry.click());await settle();
  expect(document.querySelector('[data-modal-shell]')).toBeNull();
  expect(document.activeElement).toBe(document.body);
});
