import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {LiveOrganizationPayoutReview,readPayoutDraft} from './LiveOrganizationPayoutReview';
import {getLivePayoutReadiness} from '../../../services/wallet/payoutReadiness';
import {withdrawFunds,getOrganizationPayoutReceipt} from '../../../services/walletService';
jest.mock('../../../services/wallet/payoutReadiness',()=>({getLivePayoutReadiness:jest.fn(),isExactPayoutReadiness:r=>!!r}));
jest.mock('../../../services/walletService',()=>({withdrawFunds:jest.fn(),getOrganizationPayoutReceipt:jest.fn()}));
jest.mock('../../mobile/MobileDetailSheet',()=>({MobileDetailSheet:({isOpen,workflow})=>isOpen?<div>{workflow}</div>:null}));
jest.mock('../../modals/hospital/HospitalWorkflowLayout',()=>({
 WorkflowHeading:({title,onBack})=><header>{title}{onBack&&<button onClick={onBack}>Back</button>}</header>,WorkflowGroup:({children})=><section>{children}</section>,
 WorkflowRow:({label,detail,copyValue})=><p>{label} {detail} {copyValue}</p>,WorkflowInput:({label,focusOnEntry,...props})=><label>{label}<input {...props}/></label>,
 WorkflowPrimary:({children,...props})=><button type="button" {...props}>{children}</button>,WorkflowBack:({children,...props})=><button {...props}>{children}</button>
}));
const actorId='11111111-1111-4111-8111-111111111111',organizationId='22222222-2222-4222-8222-222222222222',requestId='33333333-3333-4333-8333-333333333333';
let root,host;
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;localStorage.clear();host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);globalThis.crypto={randomUUID:jest.fn(()=>requestId)};getLivePayoutReadiness.mockResolvedValue({ready:true});});
afterEach(()=>{act(()=>root.unmount());host.remove();jest.clearAllMocks();delete globalThis.crypto;delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
const render=(readiness={ready:true})=>act(()=>root.render(<LiveOrganizationPayoutReview open actorId={actorId} organizationId={organizationId} wallet={{balance:80,currency:'USD'}} readState={{wallet:'ready'}} readiness={readiness} formatCurrency={x=>String(x)}/>));
const button=text=>Array.from(host.querySelectorAll('button')).find(b=>b.textContent===text);
const click=text=>act(async()=>button(text).click());
const enter=text=>act(()=>{const input=host.querySelector('input');Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,text);input.dispatchEvent(new Event('input',{bubbles:true}));});
const receipt={success:true,request_id:requestId,amount:12.5,currency:'USD',status:'pending'};
test('explicit confirmation, persisted ID precedes write, uncertainty resumes same ID',async()=>{withdrawFunds.mockImplementationOnce(async()=>{expect(readPayoutDraft(actorId,organizationId).requestId).toBe(requestId);throw Error('timeout');}).mockResolvedValueOnce({success:true});getOrganizationPayoutReceipt.mockResolvedValue(receipt);render();enter('12.50');await click('Continue');expect(withdrawFunds).not.toHaveBeenCalled();await click('Confirm withdrawal');expect(readPayoutDraft(actorId,organizationId).amountCents).toBe(1250);act(()=>root.render(null));render();expect(host.textContent).toContain('Check withdrawal');await click('Retry same withdrawal');expect(withdrawFunds).toHaveBeenLastCalledWith(12.5,'Organization withdrawal',organizationId,requestId,actorId);expect(host.textContent).toContain('Pending');expect(host.textContent).not.toContain('Paid');});
test('revoked provider at confirm causes no mutation',async()=>{getLivePayoutReadiness.mockRejectedValueOnce(Error('revoked'));render();enter('12.50');await click('Continue');await click('Confirm withdrawal');expect(withdrawFunds).not.toHaveBeenCalled();expect(readPayoutDraft(actorId,organizationId)).toBeNull();});
test('missing readiness disables new payment',()=>{render(null);enter('12.50');expect(button('Continue').disabled).toBe(true);});

