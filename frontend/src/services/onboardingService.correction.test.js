import { supabase } from '../lib/supabase';
import { getOnboardingCorrectionDraft } from './orgVerificationService';
import { onboardingService } from './onboardingService';

jest.mock('../lib/supabase',()=>({supabase:{rpc:jest.fn(),storage:{from:jest.fn()}}}));
jest.mock('./orgVerificationService',()=>({getOnboardingCorrectionDraft:jest.fn()}));
const projection = {profile:{id:'founder',role:'org_admin'},organizationScope:{organizationId:'org',verificationStatus:'changes_requested',primaryFacilityId:'facility'}};
const organization = {id:'org',created_by:'founder',name:'Organization',organization_type:'hospital',rejection_reason:'Provide evidence.'};

beforeEach(()=>{
 jest.clearAllMocks();
 supabase.rpc.mockResolvedValue({data:projection,error:null});
 getOnboardingCorrectionDraft.mockResolvedValue({organization,claim:null});
});
test('only the founder can load a correction draft and submitted evidence is never preselected',async()=>{
 await expect(onboardingService.getCorrectionDraft()).resolves.toMatchObject({organizationName:'Organization',correctionReason:'Provide evidence.',documents:[],termsAccepted:false});
 getOnboardingCorrectionDraft.mockResolvedValue({organization:{...organization,created_by:'another'},claim:null});
 await expect(onboardingService.getCorrectionDraft()).rejects.toMatchObject({code:'CORRECTION_NOT_OWNER'});
 expect(supabase.storage.from).not.toHaveBeenCalled();
});
test('non-admin and unavailable organization fail closed',async()=>{
 supabase.rpc.mockResolvedValue({data:{...projection,profile:{id:'founder',role:'staff'}},error:null});
 await expect(onboardingService.getCorrectionDraft()).rejects.toMatchObject({code:'CORRECTION_NOT_OWNER'});
 supabase.rpc.mockResolvedValue({data:{...projection,organizationScope:{...projection.organizationScope,verificationStatus:'pending'}},error:null});
 await expect(onboardingService.getCorrectionDraft()).rejects.toMatchObject({code:'CORRECTION_NOT_AVAILABLE'});
 expect(supabase.storage.from).not.toHaveBeenCalled();
});
