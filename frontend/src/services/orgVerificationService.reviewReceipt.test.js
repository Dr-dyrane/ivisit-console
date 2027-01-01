import {reviewOrganizationEvidence} from './orgVerificationService';
import {getCurrentUser} from './authService';
import {supabase} from '../lib/supabase';
jest.mock('../lib/supabase',()=>({supabase:{rpc:jest.fn(),auth:{getSession:jest.fn()}}}));
jest.mock('./authService',()=>({getCurrentUser:jest.fn()}));
const document={id:'doc',organization_id:'org',facility_id:'facility',facility_claim_id:'claim',review_status:'rejected',reviewed_at:'2027-01-01T10:00:00.123456Z',reviewed_by:'other',rejection_reason:'Old note',original_name:'Registration.pdf'};
const revision=Object.fromEntries(Object.entries(document).filter(([k])=>k!=='original_name'));
const expected={actorId:'admin',document};
const receipt={success:true,documentId:'doc',organizationId:'org',facilityId:'facility',facilityClaimId:'claim',status:'accepted',reviewedBy:'admin',reviewedAt:'2027-01-01T10:01:00.654321Z',rejectionReason:null};
beforeEach(()=>{jest.clearAllMocks();getCurrentUser.mockResolvedValue({id:'admin',role:'admin'});supabase.auth.getSession.mockResolvedValue({data:{session:{user:{id:'admin'}}}});supabase.rpc.mockResolvedValue({data:receipt});});
it('uses checked canonical authority, exact reviewed scope and raw revision',async()=>{
 expect(await reviewOrganizationEvidence('doc','accept','',expected)).toEqual(receipt);
 expect(supabase.rpc).toHaveBeenCalledWith('review_organization_verification_document_checked',{p_document_id:'doc',p_decision:'accept',p_note:null,p_expected_revision:revision});
});
it.each([{documentId:'other'},{reviewedBy:'other'},{status:'rejected'},{organizationId:null},{reviewedAt:null},{facilityId:null},{facilityClaimId:'wrong'},{rejectionReason:'wrong'}])('rejects mismatched receipt %o', async override=>{
 supabase.rpc.mockResolvedValue({data:{...receipt,...override}});
 await expect(reviewOrganizationEvidence('doc','accept','',expected)).rejects.toThrow('Evidence review was not reflected.');
});
it('does not allow org-admin evidence review',async()=>{
 getCurrentUser.mockResolvedValue({id:'operator',role:'org_admin'});
 await expect(reviewOrganizationEvidence('doc','accept','',expected)).rejects.toThrow('Platform admin');expect(supabase.rpc).not.toHaveBeenCalled();
});
it.each([null,{document:{...document,id:'other'}},{document:{...document,reviewed_at:undefined}},{document:{...document,facility_claim_id:undefined}}])('rejects missing or wrong reviewed snapshot %o',async value=>{
 await expect(reviewOrganizationEvidence('doc','accept','',value)).rejects.toThrow('EVIDENCE_REVIEW_REFRESH_REQUIRED');expect(supabase.rpc).not.toHaveBeenCalled();
});
it('rejects changed session or original actor mismatch before write',async()=>{
 supabase.auth.getSession.mockResolvedValue({data:{session:{user:{id:'other'}}}});
 await expect(reviewOrganizationEvidence('doc','accept','',expected)).rejects.toThrow('Evidence review unavailable');expect(supabase.rpc).not.toHaveBeenCalled();
});
it('never falls back to legacy when checked receiver rejects stale state',async()=>{
 const error={message:'EVIDENCE_REVIEW_REFRESH_REQUIRED'};
 supabase.rpc.mockResolvedValue({error});
 await expect(reviewOrganizationEvidence('doc','accept','',expected)).rejects.toEqual(error);
 expect(supabase.rpc).toHaveBeenCalledTimes(1);expect(supabase.rpc.mock.calls[0][0]).toBe('review_organization_verification_document_checked');
});
it('validates exact normalized negative review note',async()=>{
 const rejected={...receipt,status:'rejected',rejectionReason:'new note'};supabase.rpc.mockResolvedValue({data:rejected});
 expect(await reviewOrganizationEvidence('doc','reject',' new note ',expected)).toEqual(rejected);
 expect(supabase.rpc).toHaveBeenCalledWith('review_organization_verification_document_checked',{p_document_id:'doc',p_decision:'reject',p_note:'new note',p_expected_revision:revision});
});
