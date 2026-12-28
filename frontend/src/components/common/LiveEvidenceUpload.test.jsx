import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {LiveEvidenceUpload} from './LiveEvidenceUpload';
import {preparePostRegistrationEvidence,submitPostRegistrationEvidence} from '../../services/onboardingService';
import {readEvidenceDraft} from './liveEvidenceDraft';
jest.mock('../../contexts/AuthContext',()=>({useAuth:()=>({})}));
jest.mock('../../lib/supabase',()=>({demoPreviewEnabled:false}));
jest.mock('../../services/organizationsService',()=>({getOrganization:jest.fn()}));
jest.mock('../../services/onboardingService',()=>({preparePostRegistrationEvidence:jest.fn(),submitPostRegistrationEvidence:jest.fn()}));
jest.mock('../modals/hospital/HospitalWorkflowLayout',()=>({
 WorkflowHeading:({title})=><header>{title}</header>,WorkflowGroup:({children})=><section>{children}</section>,
 WorkflowRow:({label,detail,onClick})=>onClick?<button onClick={onClick}>{label}</button>:<p>{label} {detail}</p>,
 WorkflowProgress:()=>null,WorkflowBack:({children,...props})=><button {...props}>{children}</button>,
 WorkflowPrimary:({children,...props})=><button {...props}>{children}</button>
}));
const actorId='11111111-1111-4111-8111-111111111111',organizationId='22222222-2222-4222-8222-222222222222';
const target={actorId,organizationId,facilityId:null};
const scope={actorId,organization:{id:organizationId,name:'Example Org',is_active:true,verification_status:'verified'}};
const batch={...target,documents:[{storagePath:'onboarding/'+actorId+'/file.pdf',documentType:'license',originalName:'license.pdf',mimeType:'application/pdf',sizeBytes:12}]};
let root,host,onReceipt;
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;localStorage.clear();host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);onReceipt=jest.fn();});
afterEach(()=>{act(()=>root.unmount());host.remove();jest.clearAllMocks();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
const render=()=>act(()=>root.render(<LiveEvidenceUpload scope={scope} onReceipt={onReceipt}/>));
const button=text=>Array.from(host.querySelectorAll('button')).find(item=>item.textContent===text);
const click=text=>act(async()=>button(text).click());
test('chooses one file, confirms before upload, persists exact uncertain batch, resumes without another upload',async()=>{
 preparePostRegistrationEvidence.mockResolvedValue(batch);
 submitPostRegistrationEvidence.mockRejectedValueOnce(new Error('network')).mockResolvedValueOnce({outcome:'evidence_submitted',organizationId,facilityId:null,documents:[{documentId:'doc',storagePath:batch.documents[0].storagePath,reviewStatus:'pending'}],insertedCount:1});
 render();await click('License');
 const input=host.querySelector('input[type=file]'),file=new File(['verification'],'license.pdf',{type:'application/pdf'});
 await act(async()=>{Object.defineProperty(input,'files',{value:[file]});input.dispatchEvent(new Event('change',{bubbles:true}));});
 expect(preparePostRegistrationEvidence).not.toHaveBeenCalled();
 await click('Submit evidence');
 expect(readEvidenceDraft(localStorage,target)).toEqual(batch);
 expect(onReceipt).not.toHaveBeenCalled();
 expect(host.textContent).toContain('could not be confirmed');
 act(()=>root.render(null));render();
 await click('Retry submission');
 expect(preparePostRegistrationEvidence).toHaveBeenCalledTimes(1);
 expect(submitPostRegistrationEvidence).toHaveBeenLastCalledWith(batch);
 expect(readEvidenceDraft(localStorage,target)).toBeNull();
 expect(onReceipt).toHaveBeenCalledTimes(1);
 expect(host.textContent).toContain('Evidence submitted');
});
