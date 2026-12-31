import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {ModalShell} from './ModalShell';
import {MobileDetailSheet} from '../mobile/MobileDetailSheet';

let width;
const resize=value=>{
  Object.defineProperty(window,'innerWidth',{configurable:true,writable:true,value});
  window.dispatchEvent(new Event('resize'));
};

beforeEach(()=>{width=window.innerWidth;globalThis.IS_REACT_ACT_ENVIRONMENT=true;resize(390);});
afterEach(()=>{resize(width);delete globalThis.IS_REACT_ACT_ENVIRONMENT;});

it('changes presentation without remounting the workflow, losing an input, or creating a second dialog',()=>{
  const host=document.createElement('div');document.body.appendChild(host);
  const root=createRoot(host),onClose=jest.fn();
  const tree=mobileStack=><ModalShell isOpen workflowSheet detailSheet mobileStack={mobileStack} ariaLabel="Workflow" onClose={onClose} hideClose>
    <input aria-label="Draft" defaultValue="" />
  </ModalShell>;
  try {
    act(()=>root.render(tree(false)));
    const dialog=document.querySelector('[role="dialog"]'),field=dialog.querySelector('input');
    field.value='Retained draft';field.focus();
    expect(dialog.getAttribute('data-sheet-detail')).toBe('true');
    expect(document.querySelector('[data-modal-backdrop]')).not.toBeNull();
    expect(dialog.querySelector('[data-workflow-grab]')).not.toBeNull();
    act(()=>root.render(tree(true)));
    expect(document.querySelectorAll('[role="dialog"]')).toHaveLength(1);
    expect(document.querySelector('[role="dialog"]')).toBe(dialog);
    expect(dialog.querySelector('input')).toBe(field);
    expect(field.value).toBe('Retained draft');
    expect(document.activeElement).toBe(field);
    expect(dialog.getAttribute('data-mobile-stack')).toBe('true');
    expect(dialog.getAttribute('data-sheet-detail')).toBeNull();
    expect(dialog.style.maxHeight).toBe('100%');
    expect(dialog.classList.contains('rounded-none')).toBe(true);
    expect(document.querySelector('[data-modal-backdrop]')).toBeNull();
    expect(dialog.querySelector('[data-workflow-grab]')).toBeNull();

    // Changing back to the summary or to a wider layout restores the same
    // existing compact/desktop presentation without remounting the draft.
    act(()=>resize(834));
    expect(dialog.getAttribute('data-mobile-stack')).toBeNull();
    expect(dialog.querySelector('input')).toBe(field);
    expect(field.value).toBe('Retained draft');
    expect(document.querySelector('[data-modal-backdrop]')).not.toBeNull();
    expect(dialog.querySelector('[data-workflow-grab]')).not.toBeNull();
    act(()=>resize(1440));
    expect(dialog.getAttribute('data-mobile-stack')).toBeNull();
    expect(dialog.getAttribute('data-mobile-sheet')).toBeNull();
    act(()=>resize(390));
    expect(dialog.getAttribute('data-mobile-stack')).toBe('true');
    act(()=>root.render(tree(false)));
    expect(dialog.getAttribute('data-mobile-stack')).toBeNull();
    expect(dialog.querySelector('input')).toBe(field);
    expect(field.value).toBe('Retained draft');
  } finally {
    act(()=>root.unmount());host.remove();
  }
});

it('does not turn a short sheet or embedded detail into a standalone stack',()=>{
  const host=document.createElement('div');document.body.appendChild(host);
  const root=createRoot(host),onClose=jest.fn();
  try {
    act(()=>root.render(<MobileDetailSheet isOpen onClose={onClose} title="Filters" workflowActive workflow={<p>Choose</p>}/>));
    expect(document.querySelector('[role="dialog"]').getAttribute('data-mobile-stack')).toBeNull();
    act(()=>root.render(<MobileDetailSheet isOpen embedded mobileStack onClose={onClose} title="Embedded detail" workflowActive workflow={<p>Choose</p>}/>));
    expect(document.querySelector('[role="dialog"]')).toBeNull();
    expect(host.querySelector('[data-tablet-request-workflow]')).not.toBeNull();
  } finally {
    act(()=>root.unmount());host.remove();
  }
});

it('only the compact dismissible grab affordance owns drag; body and guarded workflows remain scrollable',()=>{
  const host=document.createElement('div');document.body.appendChild(host);
  const root=createRoot(host),onClose=jest.fn();
  try {
    act(()=>root.render(<ModalShell isOpen title="Read-only summary" onClose={onClose}><div>Scrollable facts</div></ModalShell>));
    const dialog=document.querySelector('[role="dialog"]');
    const grab=dialog.querySelector('[data-native-sheet-handle]');
    expect(grab).not.toBeNull();
    expect(grab.style.touchAction).toBe('none');
    expect(dialog.style.touchAction).not.toBe('pan-x');
    act(()=>root.render(<ModalShell isOpen title="Guarded workflow" workflowSheet onClose={onClose}><input aria-label="Draft"/></ModalShell>));
    expect(dialog.querySelector('[data-native-sheet-handle]')).toBeNull();
    expect(dialog.querySelector('[data-workflow-grab]')).not.toBeNull();
    expect(onClose).not.toHaveBeenCalled();
  } finally {
    act(()=>root.unmount());host.remove();
  }
});

 it('opts only read-only compact summaries into the handle gesture, never an active edit or full stack',()=>{
 const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);const onClose=jest.fn();
 try{
  act(()=>root.render(<MobileDetailSheet isOpen summaryWorkflow title="Read-only record" onClose={onClose}/>));
  expect(document.querySelector('[data-native-sheet-handle]')).not.toBeNull();
  act(()=>root.render(<MobileDetailSheet isOpen summaryWorkflow workflowActive workflow={<input aria-label="Draft"/>} title="Edit" onClose={onClose}/>));
  expect(document.querySelector('[data-native-sheet-handle]')).toBeNull();
  act(()=>root.render(<MobileDetailSheet isOpen summaryWorkflow summaryCloseDisabled title="Pending" onClose={onClose}/>));
  expect(document.querySelector('[data-native-sheet-handle]')).toBeNull();
 } finally {act(()=>root.unmount());host.remove();}
});
