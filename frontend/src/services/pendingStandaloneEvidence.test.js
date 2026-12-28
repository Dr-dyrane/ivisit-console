import {listPendingStandaloneEvidence,viewPendingStandaloneEvidence,decidePendingStandaloneEvidence} from './pendingStandaloneEvidence';
import {getCurrentUser} from './authService';
import {supabase} from '../lib/supabase';
import {openVerificationEvidence} from './verificationEvidenceReader';
import {reviewOrganizationEvidence} from './orgVerificationService';
jest.mock('../lib/supabase',()=>({demoPreviewEnabled:false,supabase:{from:jest.fn(),auth:{getSession:jest.fn()}}}));
jest.mock('./authService',()=>({getCurrentUser:jest.fn()}));
jest.mock('./verificationEvidenceReader',()=>({openVerificationEvidence:jest.fn()}));
jest.mock('./orgVerificationService',()=>({reviewOrganizationEvidence:jest.fn()}));
const org={id:'org',name:'Org'}, row={id:'document',organization_id:'org',facility_id:null,facility_claim_id:null,review_status:'pending',organization:org};
let q;
beforeEach(()=>{
 jest.clearAllMocks();
 getCurrentUser.mockResolvedValue({id:'admin',role:'admin'});
 supabase.auth.getSession.mockResolvedValue({data:{session:{user:{id:'admin'}}}});
 q={select:jest.fn(()=>q),eq:jest.fn(()=>q),is:jest.fn(()=>q),order:jest.fn(()=>q),range:jest.fn().mockResolvedValue({data:[row],count:1}),maybeSingle:jest.fn().mockResolvedValue({data:row})};
 supabase.from.mockReturnValue(q);
 openVerificationEvidence.mockResolvedValue('https://example.invalid/private');
 reviewOrganizationEvidence.mockResolvedValue({organizationId:'org',facilityClaimId:null,status:'accepted'});
});
test('pending organization-only evidence is visible independently of facility state and exact count',async()=>{
 expect(await listPendingStandaloneEvidence('admin')).toEqual({items:[row],total:1,unavailable:0,hasMore:false});
 expect(q.eq).toHaveBeenCalledWith('review_status','pending');
 expect(q.is).toHaveBeenCalledWith('facility_claim_id',null);
 expect(q.range).toHaveBeenCalledWith(0,11);
});
test('signs explicit organization scope and calls only canonical review receiver',async()=>{
 await expect(viewPendingStandaloneEvidence('admin',row)).resolves.toContain('https');
 expect(openVerificationEvidence).toHaveBeenCalledWith({organizationId:'org',facilityId:null,exactFacility:true,expectedActorId:'admin'},'document');
 await decidePendingStandaloneEvidence('admin',row,'accept');
 expect(reviewOrganizationEvidence).toHaveBeenCalledWith('document','accept','',{actorId:'admin',organizationId:'org',facilityClaimId:null});
});
test('requires correct current platform principal and rejects stale/foreign records',async()=>{
 getCurrentUser.mockResolvedValueOnce({id:'admin',role:'org_admin'});
 await expect(listPendingStandaloneEvidence('admin')).rejects.toThrow();
 expect(supabase.from).not.toHaveBeenCalled();
 q.maybeSingle.mockResolvedValueOnce({data:{...row,review_status:'accepted'}});
 await expect(decidePendingStandaloneEvidence('admin',row,'accept')).rejects.toThrow();
 q.maybeSingle.mockResolvedValueOnce({data:{...row,organization_id:'other'}});
 await expect(viewPendingStandaloneEvidence('admin',row)).rejects.toThrow();
 expect(openVerificationEvidence).not.toHaveBeenCalled();expect(reviewOrganizationEvidence).not.toHaveBeenCalled();
});
test('requires rejection note and refuses mismatched receipt',async()=>{
 await expect(decidePendingStandaloneEvidence('admin',row,'reject','')).rejects.toThrow();
 expect(reviewOrganizationEvidence).not.toHaveBeenCalled();
 reviewOrganizationEvidence.mockResolvedValueOnce({organizationId:'other',facilityClaimId:null});
 await expect(decidePendingStandaloneEvidence('admin',row,'accept')).rejects.toThrow();
});
