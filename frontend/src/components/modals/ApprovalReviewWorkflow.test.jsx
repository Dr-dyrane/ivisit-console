import React, {act} from 'react';
import { createRoot } from 'react-dom/client';
import { ApprovalReviewWorkflow } from './ApprovalReviewWorkflow';

jest.mock('../mobile/MobileDetailSheet',()=>({MobileDetailSheet:({workflow,mobileStack})=><div data-stack={String(Boolean(mobileStack))}>{workflow}</div>}));
jest.mock('../mobile/canon/WorkflowSheetNavigation',()=>({WorkflowSheetHeader:({title,onBack,backDisabled})=><header>{title}{onBack&&<button disabled={backDisabled} onClick={onBack}>Back</button>}</header>}));
jest.mock('./hospital/HospitalWorkflowLayout',()=>({WorkflowGroup:({children})=><div>{children}</div>,WorkflowActions:({children})=><div>{children}</div>,WorkflowPrimary:({children,...props})=><button {...props}>{children}</button>,WorkflowRow:({label,detail,trailingValue,onClick,disabled})=>onClick?<button disabled={disabled} onClick={onClick}>{label}</button>:<div>{label}: {detail||trailingValue}</div>}));
jest.mock('../../features/copilot',()=>({CopilotActionButton:()=>null}));
jest.mock('../../features/copilot/staffApprovalEvidence',()=>({createApprovalRecordRequest:()=>({})}));
jest.mock('../ui/ProfileIdentityHero',()=>({ProfileIdentityHero:({name})=><div>{name}</div>}));

describe('Progressive approval workflow',()=>{
 let host,root;
 const facility={id:'facility-1',name:'Demo hospital',type:'hospital',verification_status:'pending',verified:false,created_at:'2026-12-24',organization_id:'org-1',address:'Private address',onboarding_organization:{verification_status:'verified'},verification_documents:[]};
 const open=(props={})=>act(()=>root.render(<ApprovalReviewWorkflow provider={facility} isFacility onClose={jest.fn()} {...props}/>));
 const button=label=>[...host.querySelectorAll('button')].find(el=>el.textContent===label);
 const click=async label=>{await act(async()=>button(label).click());};
 beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.append(host);root=createRoot(host);});
 afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
 it('keeps detailed information behind a deliberate step and awards a seal only after confirmed approval',async()=>{
   const onVerify=jest.fn().mockResolvedValue(true);open({onVerify});
   expect(host.textContent).not.toContain('Private address');expect(host.querySelector('[data-stack]').dataset.stack).toBe('false');
   await click('View details');expect(host.querySelector('[data-stack]').dataset.stack).toBe('true');await click('Facility information');expect(host.textContent).toContain('Private address');
   expect(host.querySelector('[data-stack]').dataset.stack).toBe('true');await click('Back');await click('Back');expect(host.querySelector('[data-stack]').dataset.stack).toBe('false');await click('Approve facility');expect(host.querySelector('[data-stack]').dataset.stack).toBe('false');
   expect(onVerify).not.toHaveBeenCalled();expect(host.querySelector('[aria-label="Verified facility"]')).toBeNull();
   await click('Confirm approval');expect(onVerify).toHaveBeenCalledWith('facility-1',true);
   expect(host.querySelector('[data-approval-confirmed="facility-seal"]')).not.toBeNull();
   expect(host.querySelector('[aria-label="Verified facility"]')).not.toBeNull();
 });
 it('fails closed when approval is unconfirmed and never awards a seal for rejection',async()=>{
   const onVerify=jest.fn().mockResolvedValueOnce(false).mockResolvedValueOnce(true);open({onVerify});
   await click('Approve facility');await click('Confirm approval');
   expect(host.querySelector('[role="alert"]').textContent).toContain('not confirmed');
   expect(button('Confirm approval').disabled).toBe(true);
   expect(host.querySelector('[data-approval-confirmed]')).toBeNull();
   await click('Back');await click('Reject facility');await click('Confirm rejection');
   expect(onVerify).toHaveBeenLastCalledWith('facility-1',false);
   expect(host.querySelector('[data-approval-confirmed="decision"]')).not.toBeNull();
   expect(host.querySelector('[aria-label="Verified facility"]')).toBeNull();
 });
 it('preserves evidence gates and hides commands for read-only users',()=>{
   open({provider:{...facility,onboarding_organization:{verification_status:'pending'}},onVerify:jest.fn()});
   expect(button('Approve facility').disabled).toBe(true);
   open({onVerify:null});expect(button('Approve facility')).toBeUndefined();expect(button('Reject facility')).toBeUndefined();
 });
 it('returns from a document to its evidence list, keeping the review in the same deep presentation',async()=>{
   open({provider:{...facility,verification_documents:[{id:'doc-1',original_name:'Registration.pdf',document_type:'registration',review_status:'pending'}]}});
   await click('View details');await click('Verification evidence');
   await click('Registration.pdf');expect(host.querySelector('[data-stack]').dataset.stack).toBe('true');
   await click('Back');expect(button('Registration.pdf')).toBeTruthy();
   expect(host.querySelector('[data-stack]').dataset.stack).toBe('true');
 });
 it('keeps provider verification approve-only',async()=>{
   const onVerify=jest.fn().mockResolvedValue(true);
   open({provider:{id:'provider-1',full_name:'Example operator',provider_type:'doctor',bvn_verified:false},isFacility:false,onVerify});
   expect(host.textContent).toContain('Pending review');
   expect(button('Reject facility')).toBeUndefined();await click('Approve provider');
   expect(onVerify).not.toHaveBeenCalled();expect(host.textContent).toContain('independently verifying');expect(host.textContent).toContain('dispatch eligibility is separate');
   await click('Confirm approval');
   expect(onVerify).toHaveBeenCalledWith('provider-1',true);
   expect(host.querySelector('[data-approval-confirmed="decision"]')).not.toBeNull();
 });
});
