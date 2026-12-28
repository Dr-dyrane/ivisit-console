import { reviewOrganizationEvidence } from './orgVerificationService';
import { getCurrentUser } from './authService';
import { supabase } from '../lib/supabase';
jest.mock('../lib/supabase',()=>({supabase:{rpc:jest.fn()}}));
jest.mock('./authService',()=>({getCurrentUser:jest.fn()}));
const receipt={success:true,documentId:'doc',organizationId:'org',status:'accepted',reviewedBy:'admin',reviewedAt:'2026-12-27T00:00:00Z'};
beforeEach(()=>{
  jest.clearAllMocks();
  getCurrentUser.mockResolvedValue({id:'admin',role:'admin'});
  supabase.rpc.mockResolvedValue({data:receipt});
});
it('uses canonical receiver and only exact review receipt',async()=>{
  expect(await reviewOrganizationEvidence('doc','accept')).toEqual(receipt);
  expect(supabase.rpc).toHaveBeenCalledWith('review_organization_verification_document',{p_document_id:'doc',p_decision:'accept',p_note:null});
});
it.each([{documentId:'other'},{reviewedBy:'other'},{status:'rejected'},{organizationId:null},{reviewedAt:null}])('rejects mismatched receipt %o', async (override)=>{
  supabase.rpc.mockResolvedValue({data:{...receipt,...override}});
  await expect(reviewOrganizationEvidence('doc','accept')).rejects.toThrow('Evidence review was not reflected.');
});
it('does not allow org-admin evidence review',async()=>{
  getCurrentUser.mockResolvedValue({id:'operator',role:'org_admin'});
  await expect(reviewOrganizationEvidence('doc','accept')).rejects.toThrow('Platform admin');
  expect(supabase.rpc).not.toHaveBeenCalled();
});
