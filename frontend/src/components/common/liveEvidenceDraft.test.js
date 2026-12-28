import {evidenceDraftKey,readEvidenceDraft,persistEvidenceDraft,clearEvidenceDraft} from './liveEvidenceDraft';
const actorId='11111111-1111-4111-8111-111111111111',organizationId='22222222-2222-4222-8222-222222222222',facilityId='33333333-3333-4333-8333-333333333333';
const scope={actorId,organizationId,facilityId:null};
const batch={...scope,documents:[{storagePath:'onboarding/'+actorId+'/document.pdf',documentType:'license',originalName:'license.pdf',mimeType:'application/pdf',sizeBytes:12}]};
beforeEach(()=>localStorage.clear());
test('persists only exact descriptor batch for reload and retry, separate actor and facility',()=>{
 persistEvidenceDraft(localStorage,scope,batch);
 expect(readEvidenceDraft(localStorage,scope)).toEqual(batch);
 expect(readEvidenceDraft(localStorage,{...scope,facilityId})).toBeNull();
 expect(readEvidenceDraft(localStorage,{...scope,actorId:facilityId})).toBeNull();
 clearEvidenceDraft(localStorage,scope);expect(readEvidenceDraft(localStorage,scope)).toBeNull();
});
test('rejects manipulated paths, duplicate paths, and wrong owner instead of overwriting an uncertain batch',()=>{
 persistEvidenceDraft(localStorage,scope,batch);
 expect(()=>persistEvidenceDraft(localStorage,scope,{...batch,actorId:facilityId})).toThrow();
 expect(()=>persistEvidenceDraft(localStorage,scope,{...batch,documents:[...batch.documents,...batch.documents]})).toThrow();
 localStorage.setItem(evidenceDraftKey(scope),JSON.stringify({...batch,facilityId}));
 expect(()=>readEvidenceDraft(localStorage,scope)).toThrow();
});
