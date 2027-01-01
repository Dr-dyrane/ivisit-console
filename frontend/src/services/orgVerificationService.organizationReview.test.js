import {reviewOnboardingOrganization} from './orgVerificationService';
import {getCurrentUser} from './authService';
import {supabase} from '../lib/supabase';
jest.mock('../lib/supabase',()=>({supabase:{rpc:jest.fn(),auth:{getSession:jest.fn()}}}));
jest.mock('./authService',()=>({getCurrentUser:jest.fn()}));

const original={id:'org',updated_at:'2027-01-01T10:00:00.123456+00:00',verification_status:'pending',verified_at:null,verified_by:null,rejection_reason:null,name:'Synthetic North'};
const revision=Object.fromEntries(Object.entries(original).filter(([k])=>k!=='name'));
const receipt={success:true,organizationId:'org',status:'verified',verifiedAt:'2027-01-01T10:01:00.654321+00:00',verifiedBy:'admin',updatedAt:'2027-01-01T10:01:00.654321+00:00',rejectionReason:null,facilityCount:1,dispatchReadyFacilityCount:0};
beforeEach(()=>{jest.clearAllMocks();getCurrentUser.mockResolvedValue({id:'admin',role:'admin'});supabase.auth.getSession.mockResolvedValue({data:{session:{user:{id:'admin'}}}});supabase.rpc.mockResolvedValue({data:receipt});});
it('sends exact raw reviewed revision with microseconds; verifies all approval receipt fields',async()=>{
 expect(await reviewOnboardingOrganization('org','approve','',original)).toEqual(receipt);
 expect(supabase.rpc).toHaveBeenCalledWith('review_console_organization_checked',{p_organization_id:'org',p_decision:'approve',p_note:null,p_expected_revision:revision});
});
it.each([{organizationId:'other'},{status:'rejected'},{verifiedBy:'different'},{verifiedAt:null},{updatedAt:null},{rejectionReason:'unexpected'}])('rejects mismatched approval receipt %o',async override=>{
 supabase.rpc.mockResolvedValue({data:{...receipt,...override}});
 await expect(reviewOnboardingOrganization('org','approve','',original)).rejects.toThrow('not reflected');
});
it.each([null,{...original,id:'other'},{...original,updated_at:null},{...original,verified_by:undefined}])('fails closed on missing/wrong original state %o',async expected=>{
 await expect(reviewOnboardingOrganization('org','approve','',expected)).rejects.toThrow('ORGANIZATION_REVIEW_REFRESH_REQUIRED');expect(supabase.rpc).not.toHaveBeenCalled();
});
it('never falls back to legacy when the checked receiver is stale or unavailable',async()=>{
 const stale={message:'ORGANIZATION_REVIEW_REFRESH_REQUIRED'};
 supabase.rpc.mockResolvedValue({error:stale});
 await expect(reviewOnboardingOrganization('org','approve','',original)).rejects.toEqual(stale);
 expect(supabase.rpc).toHaveBeenCalledTimes(1);
 expect(supabase.rpc.mock.calls[0][0]).toBe('review_console_organization_checked');
});
it('denies org admin before any request',async()=>{
 getCurrentUser.mockResolvedValue({id:'admin',role:'org_admin'});
 await expect(reviewOnboardingOrganization('org','approve','',original)).rejects.toThrow('Platform admin');expect(supabase.rpc).not.toHaveBeenCalled();
});
it('checks exact normalized rejection note, not just success',async()=>{
 const rejected={...receipt,status:'rejected',verifiedAt:null,verifiedBy:null,rejectionReason:'new concern'};
 supabase.rpc.mockResolvedValue({data:rejected});
 expect(await reviewOnboardingOrganization('org','reject',' new concern ',original)).toEqual(rejected);
 expect(supabase.rpc).toHaveBeenCalledWith('review_console_organization_checked',{p_organization_id:'org',p_decision:'reject',p_note:'new concern',p_expected_revision:revision});
 supabase.rpc.mockResolvedValue({data:{...rejected,rejectionReason:'old'}});
 await expect(reviewOnboardingOrganization('org','reject','new concern',original)).rejects.toThrow('not reflected');
});

it('denies a changed or missing session before invoking the review',async()=>{
 supabase.auth.getSession.mockResolvedValue({data:{session:{user:{id:'other'}}}});
 await expect(reviewOnboardingOrganization('org','approve','',original)).rejects.toThrow('Organization review unavailable');expect(supabase.rpc).not.toHaveBeenCalled();
});
