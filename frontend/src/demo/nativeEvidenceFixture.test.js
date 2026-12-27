import {nativeEvidenceRows,readNativeEvidence,signNativeEvidence} from './nativeEvidenceFixture';
const [facility,other,org]=nativeEvidenceRows;
const admin={id:'platform',role:'admin'},owner={id:facility.uploaded_by,role:'org_admin',organization_id:facility.organization_id};
const viewer={id:owner.id,role:'viewer',organization_id:owner.organization_id};
const read=actor=>readNativeEvidence(actor,new Request('https://console-demo.invalid/rest/v1/organization_verification_documents?organization_id=eq.'+owner.organization_id+'&facility_id=eq.'+facility.facility_id+'&select=id,original_name')).json();
test('native demonstration reads only scoped facility documents and checks file owner',async()=>{
 expect(await read(admin)).toHaveLength(2);
 expect(await read(owner)).toHaveLength(2);
 expect(await read(viewer)).toHaveLength(0);
 expect(await read({...owner,organization_id:'other'})).toHaveLength(0);
 expect(signNativeEvidence(owner,facility.storage_path,60).data.signedUrl).toMatch(/^http:\/\/127\.0\.0\.1:4568\//);
 expect(signNativeEvidence(owner,other.storage_path,60).data).toBeNull();
 expect(signNativeEvidence(admin,other.storage_path,60).data).not.toBeNull();
 expect(signNativeEvidence(admin,org.storage_path,100).data).toBeNull();
});
