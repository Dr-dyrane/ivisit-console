import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {RequestConfirmationSheet} from './RequestConfirmationSheet';
jest.mock('../../ui/ModalShell',()=>({ModalShell:({isOpen,onClose,headerSlot,footer,children})=>isOpen?<div>
  {headerSlot}{children}{footer}<button aria-label="Dismiss wrapper" onClick={onClose}>Dismiss</button>
</div>:null}));
jest.mock('../canon/WorkflowSheetNavigation',()=>({
  WorkflowSheetHeader:({title})=><h2>{title}</h2>,
  WorkflowSheetNavigationProvider:({children})=>children,
}));
jest.mock('../../modals/hospital/HospitalWorkflowLayout',()=>({
  WorkflowPrimary:({children,...props})=><button {...props}>{children}</button>,
  WorkflowBack:({children,...props})=><button {...props}>{children}</button>,
}));

test.each(['default','destructive'])('%s explicit confirmation controls remain disabled during pending state',variant=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  const host=document.createElement('div');document.body.appendChild(host);const root=createRoot(host);
  const confirm=jest.fn(),close=jest.fn();
  const render=isLoading=>act(()=>root.render(<RequestConfirmationSheet isOpen onClose={close} onConfirm={confirm}
    title="Confirm synthetic action" description="Review before proceeding" variant={variant} confirmLabel="Confirm" isLoading={isLoading}/>));
  const button=text=>[...host.querySelectorAll('button')].find(node=>node.textContent===text);
  try {
    render(false);
    expect(host.textContent).toContain('Confirm synthetic action');
    expect(button('Confirm').disabled).toBe(false);
    act(()=>button('Confirm').click());expect(confirm).toHaveBeenCalledTimes(1);
    render(true);
    expect(button('Processing…').disabled).toBe(true);expect(button('Cancel').disabled).toBe(true);
    act(()=>{button('Processing…').click();button('Cancel').click();host.querySelector('[aria-label="Dismiss wrapper"]').click();});
    expect(confirm).toHaveBeenCalledTimes(1);expect(close).not.toHaveBeenCalled();
    render(false);
    act(()=>button('Cancel').click());expect(close).toHaveBeenCalledTimes(1);
  } finally {act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;}
});
