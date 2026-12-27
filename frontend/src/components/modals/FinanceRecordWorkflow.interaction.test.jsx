import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {InsuranceModal} from './InsuranceModal';
import {SubscriptionModal} from './SubscriptionModal';
import {getInsuranceBillingOutcomes} from '../../services/insuranceService';

jest.mock('../mobile/MobileDetailSheet',()=>({MobileDetailSheet:({workflow,isOpen})=>isOpen?<div>{workflow}</div>:null}));
jest.mock('../mobile/canon/WorkflowSheetNavigation',()=>({WorkflowSheetHeader:({title,onBack})=><header>{title}{onBack&&<button onClick={onBack}>Back</button>}</header>}));
jest.mock('./hospital/HospitalWorkflowLayout',()=>({WorkflowGroup:({children})=><div>{children}</div>,WorkflowRow:({label,detail,onClick})=>onClick?<button onClick={onClick}>{label}</button>:<div>{label}: {detail}</div>}));
jest.mock('../mobile/canon/GroupedList',()=>({ROW_IDENTITY_TONES:{muted:'muted',active:'active',success:'success'},GroupPanel:({children})=><div>{children}</div>,MetricRow:({label,value})=><div>{label}: {value}</div>}));
jest.mock('../../features/copilot',()=>({CopilotActionButton:()=>null}));
jest.mock('../../features/copilot/finalDomainRequests',()=>({createInsuranceRecordRequest:()=>({}),createSubscriberRecordRequest:()=>({})}));
jest.mock('../../services/insuranceService',()=>({EMPTY_INSURANCE_BILLING_REFERENCES:{}, getInsuranceBillingOutcomes:jest.fn(),resolveInsuranceBillingReferences:jest.fn().mockResolvedValue({})}));
jest.mock('../console/primitives',()=>({CopyChip:()=>null}));

describe('Role-scoped progressive records',()=>{
 let host,root;
 const policy={id:'policy-1',policy_holder_name:'Synthetic Member',provider_name:'Synthetic Provider',policy_number:'PRIVATE123',coverage_percentage:0,status:'active',verified:true};
 const subscriber={id:'subscriber-1',email:'example@example.invalid',status:'unsubscribed',unsubscribed_at:'2025-01-01',welcome_email_sent:true,welcome_email_sent_at:'2024-12-25'};
 const show=(element)=>act(()=>root.render(element));
 const button=(label)=>[...host.querySelectorAll('button')].find(b=>b.textContent===label);
 const click=async(label)=>act(async()=>button(label).click());
 beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.append(host);root=createRoot(host);getInsuranceBillingOutcomes.mockReset().mockResolvedValue({data:[]});});
 afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
 it('reads insurance summary first and queries exact-policy billing only after deliberate opening',async()=>{
   show(<InsuranceModal isOpen canRead mode="view" policy={policy} onClose={jest.fn()}/>);
   expect(host.textContent).toContain('Synthetic Provider');expect(host.textContent).toContain('0%');expect(host.textContent).not.toContain('PRIVATE123');expect(getInsuranceBillingOutcomes).not.toHaveBeenCalled();
   expect(button('Member and provider')).toBeUndefined();
   expect(button('Billing outcomes')).toBeUndefined();
   await click('View details');await click('Member and provider');expect(host.textContent).toContain('PRIVATE123');await click('Back');
   await click('Billing outcomes');expect(getInsuranceBillingOutcomes).toHaveBeenCalledWith(expect.objectContaining({policyId:'policy-1',limit:5}));await click('Back');await click('Back');
   expect(host.querySelector('input')).toBeNull();expect(button('Save')).toBeUndefined();
   show(<InsuranceModal isOpen canRead mode="view" policy={{...policy,id:'policy-2',policy_holder_name:'Other member'}} onClose={jest.fn()}/>);
   expect(host.textContent).toContain('Other member');expect(host.querySelector('[data-insurance-workflow-stage]').dataset.insuranceWorkflowStage).toBe('summary');
 });
 it('fails closed for denied readers or unsupported mode',()=>{
   show(<InsuranceModal isOpen canRead={false} mode="view" policy={policy} onClose={jest.fn()}/>);
   expect(host.textContent).not.toContain('Synthetic Member');expect(getInsuranceBillingOutcomes).not.toHaveBeenCalled();
   show(<SubscriptionModal isOpen canRead mode="edit" subscriber={subscriber}/>);
   expect(host.textContent).not.toContain(subscriber.email);
 });
 it('surfaces honest unknowns and lifecycle evidence without command authority',async()=>{
   show(<SubscriptionModal isOpen canRead mode="view" subscriber={{...subscriber,status:null,type:null}}/>);
   expect(host.textContent).toContain('Unknown');expect(host.textContent).not.toContain('Free');expect(host.textContent).not.toContain('Pending');
   show(<SubscriptionModal isOpen canRead mode="view" subscriber={subscriber}/>);
   expect(host.textContent).not.toContain('Welcome email');await click('View details');expect(host.textContent).toContain('Welcome email');expect(host.textContent).toContain('Unsubscribed');await click('Back');
   expect(host.querySelector('input')).toBeNull();expect(button('Save')).toBeUndefined();expect(button('Send welcome')).toBeUndefined();
 });
});
