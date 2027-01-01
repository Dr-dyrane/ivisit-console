import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {PendingEvidenceApprovalsEntry} from './PendingEvidenceApprovalsEntry';
import {listPendingStandaloneEvidence,decidePendingStandaloneEvidence,viewPendingStandaloneEvidence} from '../../../services/pendingStandaloneEvidence';
jest.mock('../../../lib/supabase',()=>({demoPreviewEnabled:false}));
jest.mock('../../../services/pendingStandaloneEvidence',()=>({listPendingStandaloneEvidence:jest.fn(),decidePendingStandaloneEvidence:jest.fn(),viewPendingStandaloneEvidence:jest.fn()}));
jest.mock('../../mobile/MobileDetailSheet',()=>({MobileDetailSheet:({isOpen,workflow})=>isOpen?<div>{workflow}</div>:null}));
jest.mock('../../modals/hospital/HospitalWorkflowLayout',()=>({
 WorkflowHeading:({title})=><header>{title}</header>,WorkflowGroup:({children})=><section>{children}</section>,
 WorkflowRow:({label,detail,onClick})=>onClick?<button onClick={onClick}>{label}</button>:<p>{label} {detail}</p>,
 WorkflowTextarea:({label,...props})=><label>{label}<textarea {...props}/></label>,
 WorkflowPrimary:({children,...props})=><button {...props}>{children}</button>,WorkflowBack:({children,...props})=><button {...props}>{children}</button>,
}));
const row={id:'doc',organization_id:'org',facility_id:null,facility_claim_id:null,organization:{name:'Example Org'},original_name:'License.pdf',document_type:'license',review_status:'pending',reviewed_at:null,reviewed_by:null,rejection_reason:null};
let root,host;
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);listPendingStandaloneEvidence.mockResolvedValue({items:[row],total:1});});
afterEach(()=>{act(()=>root.unmount());host.remove();jest.clearAllMocks();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
const button=text=>Array.from(host.querySelectorAll('button')).find(item=>item.textContent===text);
const click=text=>act(async()=>button(text).click());
test('opens exact dossier and requires explicit accept confirmation before review',async()=>{
 decidePendingStandaloneEvidence.mockResolvedValue({status:'accepted'});
 await act(async()=>root.render(<PendingEvidenceApprovalsEntry actorId="admin"/>));
 await click('Verification evidence');await click('License.pdf');
 expect(host.textContent).toContain('Example Org');
 await click('Accept evidence');
 expect(decidePendingStandaloneEvidence).not.toHaveBeenCalled();
 expect(host.textContent).toContain('Confirm decision');
 await click('Confirm acceptance');
 expect(decidePendingStandaloneEvidence).toHaveBeenCalledWith('admin',row,'accept','');
 expect(host.textContent).toContain('Evidence accepted');
 expect(viewPendingStandaloneEvidence).not.toHaveBeenCalled();
});

test('stale decision clears selected evidence, refreshes queue and never reports success',async()=>{
 decidePendingStandaloneEvidence.mockRejectedValueOnce(new Error('EVIDENCE_REVIEW_REFRESH_REQUIRED'));
 await act(async()=>root.render(<PendingEvidenceApprovalsEntry actorId="admin"/>));
 await click('Verification evidence');await click('License.pdf');await click('Accept evidence');await click('Confirm acceptance');
 expect(decidePendingStandaloneEvidence).toHaveBeenCalledWith('admin',row,'accept','');
 expect(host.textContent).toContain('Decision could not be confirmed');expect(host.textContent).not.toContain('Review recorded');
 expect(button('Confirm acceptance')).toBeUndefined();expect(listPendingStandaloneEvidence.mock.calls.length).toBeGreaterThan(1);
});
