import {reviewFacilityClaim} from './orgVerificationService';
import {getCurrentUser} from './authService';
import {supabase} from '../lib/supabase';
jest.mock('../lib/supabase',()=>({supabase:{rpc:jest.fn(),auth:{getSession:jest.fn()}}}));
jest.mock('./authService',()=>({getCurrentUser:jest.fn()}));
const claim={id:'claim',organization_id:'org',facility_id:'facility',submitted_by:'applicant',additional_facility_claim:false,status:'pending',claim_note:'Context',review_note:null,reviewed_at:null,reviewed_by:null,updated_at:'2027-01-01T10:00:00.123456Z',created_at:'2026-12-26T00:00:00Z'};
const revision=Object.fromEntries(Object.entries(claim).filter(([k])=>k!=='created_at'));
const receipt={success:true,claimId:'claim',organizationId:'org',facilityId:'facility',status:'approved',facilityOwnershipLinked:true,reviewedAt:'2027-01-01T10:01:00.654321Z',reviewedBy:'admin',reviewNote:null,updatedAt:'2027-01-01T10:01:00.654321Z',facilityDispatchEligible:false};
beforeEach(()=>{jest.clearAllMocks();getCurrentUser.mockResolvedValue({id:'admin',role:'admin'});supabase.auth.getSession.mockResolvedValue({data:{session:{user:{id:'admin'}}}});supabase.rpc.mockResolvedValue({data:receipt});});
it('routes initial claim with the exact reviewed context and raw revision, verifies receipt',async()=>{
 expect(await reviewFacilityClaim('claim','approve','',claim)).toEqual(receipt);
 expect(supabase.rpc).toHaveBeenCalledWith('review_initial_facility_claim_checked',{p_claim_id:'claim',p_decision:'approve',p_note:null,p_expected_revision:revision});
});
it.each([{claimId:'other'},{facilityId:'other'},{organizationId:'other'},{status:'rejected'},{facilityOwnershipLinked:false},{reviewedBy:'other'},{reviewedAt:null},{updatedAt:null},{reviewNote:'wrong'}])('refuses mismatched initial claim receipt %o',async override=>{
 supabase.rpc.mockResolvedValue({data:{...receipt,...override}});
 await expect(reviewFacilityClaim('claim','approve','',claim)).rejects.toThrow('not reflected');
});
it.each([null,{...claim,id:'other'},{...claim,additional_facility_claim:undefined},{...claim,updated_at:null},{...claim,claim_note:undefined},{...claim,submitted_by:null}])('does not route missing or mismatched scope into legacy API %o',async expected=>{
 await expect(reviewFacilityClaim('claim','approve','',expected)).rejects.toThrow('CLAIM_REVIEW_REFRESH_REQUIRED');expect(supabase.rpc).not.toHaveBeenCalled();
});
it('leaves explicitly additional claims on the existing canonical receiver',async()=>{
 const additional={...claim,additional_facility_claim:true};
 const old={success:true,claimId:'claim',status:'approved',facilityOwnershipLinked:true};
 supabase.rpc.mockResolvedValue({data:old});
 expect(await reviewFacilityClaim('claim','approve','',additional)).toEqual(old);
 expect(supabase.rpc).toHaveBeenCalledWith('review_console_facility_claim',{p_claim_id:'claim',p_decision:'approve',p_note:null});
});
it('never falls back when the initial checked API denies stale review',async()=>{
 const error={message:'CLAIM_REVIEW_REFRESH_REQUIRED'};supabase.rpc.mockResolvedValue({error});
 await expect(reviewFacilityClaim('claim','approve','',claim)).rejects.toEqual(error);expect(supabase.rpc).toHaveBeenCalledTimes(1);expect(supabase.rpc.mock.calls[0][0]).toBe('review_initial_facility_claim_checked');
});
it('validates current platform principal and session before initial review',async()=>{
 getCurrentUser.mockResolvedValueOnce({id:'operator',role:'org_admin'});
 await expect(reviewFacilityClaim('claim','approve','',claim)).rejects.toThrow('Platform admin');
 supabase.auth.getSession.mockResolvedValue({data:{session:{user:{id:'other'}}}});
 await expect(reviewFacilityClaim('claim','approve','',claim)).rejects.toThrow('Facility claim review unavailable');
 expect(supabase.rpc).not.toHaveBeenCalled();
});
it('checks negative decision and exact normalized note without claiming unlink',async()=>{
 const neg={...receipt,status:'rejected',facilityOwnershipLinked:false,reviewNote:'new note'};supabase.rpc.mockResolvedValue({data:neg});
 expect(await reviewFacilityClaim('claim','reject',' new note ',claim)).toEqual(neg);
 expect(supabase.rpc).toHaveBeenCalledWith('review_initial_facility_claim_checked',{p_claim_id:'claim',p_decision:'reject',p_note:'new note',p_expected_revision:revision});
});
