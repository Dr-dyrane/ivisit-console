import { readVerificationEvidence, openVerificationEvidence } from './verificationEvidenceReader';
import { supabase } from '../lib/supabase';
import { getCurrentUser } from './authService';
jest.mock('../lib/supabase',()=>({supabase:{from:jest.fn(),storage:{from:jest.fn()}}}));
jest.mock('./authService',()=>({getCurrentUser:jest.fn()}));
const doc={id:'doc',organization_id:'org',facility_id:'facility',uploaded_by:'uploader',original_name:'License.pdf',document_type:'license',review_status:'accepted',storage_path:'onboarding/uploader/license.pdf'};
const scope={organizationId:'org',facilityId:'facility'};
const sign=jest.fn();
function rows(candidate=doc,facility={id:'facility',organization_id:'org'}){
 supabase.from.mockImplementation(table=>{
  const q={select:jest.fn(()=>q),eq:jest.fn(()=>q),is:jest.fn(()=>q),order:jest.fn().mockResolvedValue({data:[candidate,{...doc,id:'foreign',organization_id:'other'}]}),maybeSingle:jest.fn().mockResolvedValue({data:table==='hospitals'?facility:candidate})};
  return q;
 });
}
beforeEach(()=>{
 jest.clearAllMocks();rows();
 getCurrentUser.mockResolvedValue({id:'uploader',role:'org_admin',organization_id:'org'});
 supabase.storage.from.mockReturnValue({createSignedUrl:sign});
 sign.mockResolvedValue({data:{signedUrl:'https://example.invalid/private-signed'}});
});
it('reads scoped metadata and signs only on explicit owner action',async()=>{
 expect(await readVerificationEvidence(scope)).toEqual([{id:'doc',name:'License.pdf',type:'license',status:'accepted',canOpen:true}]);
 expect(sign).not.toHaveBeenCalled();
 expect(await openVerificationEvidence(scope,'doc')).toBe('https://example.invalid/private-signed');
 expect(sign).toHaveBeenCalledWith(doc.storage_path,60);
});
it('lets the same organization administrator see status without granting another uploader’s file',async()=>{
 getCurrentUser.mockResolvedValue({id:'other-user',role:'org_admin',organization_id:'org'});
 expect((await readVerificationEvidence(scope))[0].canOpen).toBe(false);
 await expect(openVerificationEvidence(scope,'doc')).rejects.toThrow('Document could not be opened.');
 expect(sign).not.toHaveBeenCalled();
});
it.each([{id:'uploader',role:'viewer',organization_id:'org'},{id:'uploader',role:'org_admin',organization_id:'other'},null])('rejects unauthorized actor before database or signing',async(actor)=>{
 getCurrentUser.mockResolvedValue(actor);
 expect(await readVerificationEvidence(scope)).toBeNull();
 await expect(openVerificationEvidence(scope,'doc')).rejects.toThrow();
 expect(supabase.from).not.toHaveBeenCalled();expect(sign).not.toHaveBeenCalled();
});
it('platform administrator can open existing evidence in exact organization scope',async()=>{
 getCurrentUser.mockResolvedValue({id:'platform',role:'admin'});
 expect(await openVerificationEvidence({organizationId:'org'},'doc')).toBe('https://example.invalid/private-signed');
});
it.each([{...doc,facility_id:'foreign'},{...doc,organization_id:'other'},{...doc,id:'foreign'},{...doc,storage_path:'onboarding/uploader/../secret.pdf'}])('rejects cross-dossier and invalid paths',async(candidate)=>{
 rows(candidate);
 await expect(openVerificationEvidence(scope,'doc')).rejects.toThrow();
 expect(sign).not.toHaveBeenCalled();
});
it('does not expose signed URL or try a public fallback on Storage refusal',async()=>{
 sign.mockResolvedValue({error:{message:'private token'}});
 await expect(openVerificationEvidence(scope,'doc')).rejects.toThrow(/^Document could not be opened\.$/);
 expect(sign).toHaveBeenCalledTimes(1);
});

it('requires actual null facility for organization-only pending evidence sign',async()=>{
 getCurrentUser.mockResolvedValue({id:'platform',role:'admin'});
 await expect(openVerificationEvidence({organizationId:'org',facilityId:null,exactFacility:true},'doc')).rejects.toThrow();
 expect(sign).not.toHaveBeenCalled();
 rows({...doc,facility_id:null});
 await expect(openVerificationEvidence({organizationId:'org',facilityId:null,exactFacility:true},'doc')).resolves.toContain('https');
});