import React,{act} from 'react';
import {createRoot} from 'react-dom/client';
import {useVerificationQueueController} from './useVerificationQueueController';
import {getVerificationQueue,subscribeToVerificationQueue} from '../../../services/verificationService';
import {getOrgVerificationQueue,subscribeToOrgVerificationQueue,reviewFacilityClaim,reviewOnboardingOrganization,reviewOrganizationEvidence} from '../../../services/orgVerificationService';
import {toast} from 'sonner';
import {handleApiError} from '../../../utils/errorHandler';
jest.mock('../../../services/verificationService',()=>({getVerificationQueue:jest.fn(),subscribeToVerificationQueue:jest.fn(),verifyProvider:jest.fn()}));
jest.mock('../../../services/orgVerificationService',()=>({getOrgVerificationQueue:jest.fn(),subscribeToOrgVerificationQueue:jest.fn(),verifyOrganization:jest.fn(),getPrivateVerificationDocumentUrl:jest.fn(),reviewFacilityClaim:jest.fn(),reviewOnboardingOrganization:jest.fn(),reviewOrganizationEvidence:jest.fn()}));
jest.mock('sonner',()=>({toast:{success:jest.fn(),error:jest.fn()}}));
jest.mock('../../../utils/errorHandler',()=>({handleApiError:jest.fn()}));
let host,root,state;
const Harness=({canApprove=true})=>{state=useVerificationQueueController({canReview:true,canApprove,initialQueueType:'organizations'});return null};
const empty={data:[],pagination:{total:0},stats:{pending:0,total:0}};
beforeEach(()=>{globalThis.IS_REACT_ACT_ENVIRONMENT=true;jest.clearAllMocks();getVerificationQueue.mockResolvedValue(empty);getOrgVerificationQueue.mockResolvedValue(empty);subscribeToVerificationQueue.mockReturnValue(()=>{});subscribeToOrgVerificationQueue.mockReturnValue(()=>{});host=document.createElement('div');document.body.append(host);root=createRoot(host);});
afterEach(()=>{act(()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
test.each([
 ['handleReviewOnboardingOrganization',reviewOnboardingOrganization,'ORGANIZATION_REVIEW_REFRESH_REQUIRED','Organization review changed.'],
 ['handleReviewEvidence',reviewOrganizationEvidence,'EVIDENCE_REVIEW_REFRESH_REQUIRED','Evidence review changed.'],
 ['handleReviewClaim',reviewFacilityClaim,'CLAIM_REVIEW_REFRESH_REQUIRED','Ownership claim changed.'],
])('integrated %s forwards original state, refreshes after stale denial, never claims success',async(method,command,code,label)=>{
 await act(async()=>root.render(<Harness/>));const before=getOrgVerificationQueue.mock.calls.length;command.mockRejectedValueOnce(new Error(code));
 const original={id:'synthetic-identifier',revision:'original'};let answer;
 await act(async()=>{answer=await state[method]('synthetic-identifier','approve','',original);});
 expect(answer).toBe(false);expect(command).toHaveBeenCalledTimes(1);
 expect(command).toHaveBeenCalledWith('synthetic-identifier','approve','',method==='handleReviewEvidence'?{document:original}:original);
 expect(toast.success).not.toHaveBeenCalled();expect(toast.error).toHaveBeenCalledWith(expect.stringContaining(label));
 expect(handleApiError).not.toHaveBeenCalled();expect(getOrgVerificationQueue.mock.calls.length).toBeGreaterThan(before);
});
test('all merged review actions still deny a nonapproving reader before service invocation',async()=>{
 await act(async()=>root.render(<Harness canApprove={false}/>));let results;
 await act(async()=>{results=await Promise.all([state.handleReviewEvidence('doc','accept','',{}),state.handleReviewClaim('claim','approve','',{}),state.handleReviewOnboardingOrganization('org','approve','',{})]);});
 expect(results).toEqual([false,false,false]);expect(reviewOrganizationEvidence).not.toHaveBeenCalled();expect(reviewFacilityClaim).not.toHaveBeenCalled();expect(reviewOnboardingOrganization).not.toHaveBeenCalled();
});
