import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {OrganizationPayoutReview,PayoutReviewEntry} from './OrganizationPayoutReview';
jest.mock('../../mobile/MobileDetailSheet',()=>({MobileDetailSheet:({isOpen,workflow,onClose})=>isOpen?<div><button onClick={onClose}>Close</button>{workflow}</div>:null}));
jest.mock('../../modals/hospital/HospitalWorkflowLayout',()=>({
  WorkflowHeading:({title,onBack})=><header>{title}{onBack&&<button onClick={onBack}>Back</button>}</header>,
  WorkflowGroup:({children})=><section>{children}</section>,
  WorkflowRow:({label,detail,onClick,copyValue})=>onClick?<button onClick={onClick}>{label}</button>:<p>{label} {detail} {copyValue}</p>,
  WorkflowInput:({label,focusOnEntry,...props})=><label>{label}<input {...props}/></label>,
  WorkflowPrimary:({children,...props})=><button type="button" {...props}>{children}</button>,
}));
const organizationId='22222222-2222-4222-8222-222222222222';
const requestId='33333333-3333-4333-8333-333333333333';
let host,root;
beforeEach(()=>{
  globalThis.IS_REACT_ACT_ENVIRONMENT=true;
  host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);
  globalThis.crypto={randomUUID:jest.fn(()=>requestId)};
});
afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;delete globalThis.crypto;});
const render=(open=true)=>act(()=>root.render(<OrganizationPayoutReview open={open} onClose={()=>render(false)} organizationId={organizationId} wallet={{balance:80,currency:'USD'}} readState={{wallet:'ready'}} formatCurrency={(value)=>'$'+Number(value).toFixed(2)}/>));
const button=text=>Array.from(host.querySelectorAll('button')).find(b=>b.textContent===text);
const click=text=>act(()=>button(text).click());
const enter=text=>act(()=>{
  const input=host.querySelector('input');
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,text);
  input.dispatchEvent(new Event('input',{bubbles:true}));
});
test('review-only entry does not render if caller has no demo capability',()=>{
  act(()=>root.render(<PayoutReviewEntry/>));expect(host.textContent).toBe('');
});
test('validates amount, retains request identity through back and close, and never confuses pending with paid',()=>{
  render();expect(host.textContent).toContain('No money moves');
  expect(button('Continue').disabled).toBe(true);
  enter('81');expect(button('Continue').disabled).toBe(true);
  enter('12.50');expect(button('Continue').disabled).toBe(false);
  click('Continue');expect(host.textContent).toContain('Sample payout account');
  click('Back');click('Continue');expect(globalThis.crypto.randomUUID).toHaveBeenCalledTimes(1);
  click('Simulate withdrawal');expect(host.textContent).toContain('Simulated pending');
  expect(host.textContent).toContain(requestId);expect(host.textContent).not.toContain('Simulated paid');
  click('Close');expect(host.textContent).toBe('');render();
  expect(host.textContent).toContain(requestId);
  click('Simulate payout paid');expect(host.textContent).toContain('Simulated paid');
  expect(host.textContent).toContain(requestId);expect(button('Simulate payout failed')).toBeUndefined();
});
test('simulated failure is a terminal failure and never a paid receipt',()=>{
  render();enter('1');click('Continue');click('Simulate withdrawal');click('Simulate payout failed');
  expect(host.textContent).toContain('Simulated failed');expect(host.textContent).not.toContain('Simulated paid');
});
