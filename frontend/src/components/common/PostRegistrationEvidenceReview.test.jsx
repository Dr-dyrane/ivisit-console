import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {PostRegistrationEvidenceReview} from './PostRegistrationEvidenceReview';
jest.mock('../../contexts/AuthContext',()=>({useAuth:()=>({})}));
jest.mock('../../services/organizationsService',()=>({getOrganization:jest.fn()}));
jest.mock('../modals/hospital/HospitalWorkflowLayout',()=>({
 WorkflowHeading:({title,onBack})=><header>{title}<button onClick={onBack}>Back</button></header>,
 WorkflowGroup:({children})=><section>{children}</section>,
 WorkflowRow:({label,detail,onClick})=>onClick?<button onClick={onClick}>{label}</button>:<p>{label} {detail}</p>,
 WorkflowPrimary:({children,...props})=><button {...props}>{children}</button>,
 WorkflowBack:({children,...props})=><button {...props}>{children}</button>,
 WorkflowProgress:({step,total})=><span>{step}/{total}</span>,
}));
const actorId='11111111-1111-4111-8111-111111111111';
const organization={id:'22222222-2222-4222-8222-222222222222',name:'Sample organization'};
const facility={id:'33333333-3333-4333-8333-333333333333',name:'Sample hospital',organization_id:organization.id,verified:true,verification_status:'verified'};
const sampleIds=['44444444-4444-4444-8444-444444444444','55555555-5555-4555-8555-555555555555'];
let host,root,onReceipt,onClose;
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);globalThis.crypto={randomUUID:jest.fn().mockReturnValueOnce(sampleIds[0]).mockReturnValueOnce(sampleIds[1])};onReceipt=jest.fn();onClose=jest.fn();});
afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;delete globalThis.crypto;});
const render=(savedDraft)=>act(()=>root.render(<PostRegistrationEvidenceReview scope={{organization,actorId}} facility={facility} savedDraft={savedDraft} onClose={onClose} onReceipt={onReceipt}/>));
const click=label=>act(()=>Array.from(host.querySelectorAll('button')).find(b=>b.textContent===label).click());
test('separate facility scope, multiple sample evidence, truthful receipt',()=>{
 render();expect(host.textContent).toContain('No document is uploaded');
 click('Sample hospital');click('License');click('Add another sample');click('Registration');
 expect(host.textContent).toContain('2/3');click('Simulate submission');
 expect(onReceipt).toHaveBeenCalledTimes(1);expect(onReceipt.mock.calls[0][0]).toMatchObject({organizationId:organization.id,facilityId:facility.id,insertedCount:2,simulated:true,documents:[{documentId:sampleIds[0],reviewStatus:'pending'},{documentId:sampleIds[1],reviewStatus:'pending'}]});
 expect(host.textContent).toContain('Verification status unchanged');click('Done');expect(onClose).toHaveBeenCalledWith(null);
});
test('upload later retains exact sample IDs and organization scope',()=>{
 render();click('Sample organization');click('Identity');click('Upload later');
 const draft=onClose.mock.calls[0][0];expect(draft.target.facilityId).toBeNull();expect(draft.documents[0].id).toBe(sampleIds[0]);
 act(()=>root.render(null));render(draft);expect(host.textContent).toContain('sample-identity.pdf');click('Simulate submission');
 expect(onReceipt.mock.calls[0][0]).toMatchObject({facilityId:null,documents:[{documentId:sampleIds[0],reviewStatus:'pending'}]});
});
