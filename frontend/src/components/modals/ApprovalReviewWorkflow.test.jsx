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

 it('captures the original reviewed organization snapshot even when newer props arrive before confirmation',async()=>{
   const old={id:'org-1',name:'Synthetic North',verification_status:'pending',updated_at:'2027-01-01T10:00:00.123456Z',verified_at:null,verified_by:null,rejection_reason:null};
   const prior={...facility,onboarding_organization:old,verification_documents:[{id:'doc',review_status:'accepted'}]};
   const onReviewOrganization=jest.fn().mockResolvedValue(false);
   open({provider:prior,onReviewOrganization});
   await click('View details');await click('Organization review');await click('Approve organization');
   const changed={...old,verification_status:'rejected',updated_at:'2027-01-01T10:01:00.654321Z',rejection_reason:'new review'};
   open({provider:{...prior,onboarding_organization:changed},onReviewOrganization});
   await click('Confirm approval');
   expect(onReviewOrganization).toHaveBeenCalledWith('org-1','approve','',old);
   expect(host.querySelector('[data-approval-confirmed]')).toBeNull();
   expect(host.querySelector('[role="alert"]').textContent).toContain('Review the latest status');
   expect(button('Confirm approval').disabled).toBe(true);
 });

 it('carries exact original evidence snapshot even when current props change before decision',async()=>{
  const original={id:'doc-1',organization_id:'org-1',facility_id:'facility-1',facility_claim_id:null,original_name:'Registration.pdf',document_type:'registration',review_status:'pending',reviewed_at:null,reviewed_by:null,rejection_reason:null};
  const previous={...facility,verification_documents:[original]};
  const onReviewEvidence=jest.fn().mockResolvedValue(false);
  open({provider:previous,onReviewEvidence});
  await click('View details');await click('Verification evidence');await click('Registration.pdf');await click('Accept evidence');
  open({provider:{...previous,verification_documents:[{...original,review_status:'rejected',reviewed_at:'2027-01-01T10:00:00Z',reviewed_by:'other',rejection_reason:'newer'}]},onReviewEvidence});
  await click('Confirm approval');
  expect(onReviewEvidence).toHaveBeenCalledWith('doc-1','accept','',original);
  expect(host.querySelector('[data-approval-confirmed]')).toBeNull();
  expect(button('Confirm approval').disabled).toBe(true);
 });

 it('retains exact initial ownership claim as reviewed even when newer props arrive',async()=>{
   const original={id:'claim-1',organization_id:'org-1',facility_id:'facility-1',submitted_by:'applicant',additional_facility_claim:false,status:'pending',claim_note:'Original context',review_note:null,reviewed_at:null,reviewed_by:null,updated_at:'2027-01-01T10:00:00.123456Z'};
   const prior={...facility,facility_claim:original,verification_documents:[{id:'doc',organization_id:'org-1',facility_claim_id:'claim-1',review_status:'accepted'}]};
   const onReviewClaim=jest.fn().mockResolvedValue(false);
   open({provider:prior,onReviewClaim});await click('View details');await click('Ownership claim');await click('Approve ownership');
   open({provider:{...prior,facility_claim:{...original,status:'rejected',review_note:'Newer review',updated_at:'2027-01-01T10:01:00.654321Z'}},onReviewClaim});
   await click('Confirm approval');expect(onReviewClaim).toHaveBeenCalledWith('claim-1','approve','',original);
   expect(host.querySelector('[data-approval-confirmed]')).toBeNull();expect(button('Confirm approval').disabled).toBe(true);
 });
});
