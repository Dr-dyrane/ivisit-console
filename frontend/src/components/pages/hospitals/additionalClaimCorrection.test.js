import {enrichClaimCandidates,ensureCurrentAdditionalClaim,isExactClaimReceipt,confirmClaimEvidence,confirmHospitalSubmissionEvidence} from './additionalClaimCorrection';
const claim={id:'claim',organization_id:'org',facility_id:'hospital',status:'changes_requested',additional_facility_claim:true,review_note:'Current licence',updated_at:'2026-12-26'};
const candidate={id:'hospital',action:'claim',name:'Hospital'};
const query=(data,error=null)=>{const q={select:jest.fn(()=>q),eq:jest.fn(()=>q),in:jest.fn(()=>q),then:resolve=>resolve({data,error})};return {from:jest.fn(()=>q),q};};
test('only exact organization and facility claim matched, including note and state',async()=>{
 const client=query([claim]);const [row]=await enrichClaimCandidates(client,'org',[candidate]);
 expect(row.additionalClaim).toEqual(claim);
 expect(client.q.eq).toHaveBeenCalledWith('organization_id','org');
 expect(client.q.in).toHaveBeenCalledWith('facility_id',['hospital']);
 await expect(ensureCurrentAdditionalClaim(client,'org',row)).resolves.toBeUndefined();
});
test.each([[],[{...claim,status:'approved'}],[{...claim,review_note:'Changed'}],[{...claim,id:'other'}],[claim,claim]].map(rows=>[rows]))('stale, missing or ambiguous claim fails closed %#',async(rows)=>{
 await expect(ensureCurrentAdditionalClaim(query(rows),'org',{...candidate,additionalClaim:claim})).rejects.toThrow('Claim changed');
});
test('cross-org and failed reads fail closed',async()=>{
 await expect(enrichClaimCandidates(query([{...claim,organization_id:'foreign'}]),'org',[candidate])).rejects.toThrow();
 await expect(enrichClaimCandidates(query(null,Error('denied')),'org',[candidate])).rejects.toThrow();
});
test('new claim unexpectedly present changes the search state',async()=>{
 await expect(ensureCurrentAdditionalClaim(query([claim]),'org',candidate)).rejects.toThrow();
});
test('exact receipt and persisted evidence required before success',async()=>{
 const selected={...candidate,additionalClaim:claim};
 expect(isExactClaimReceipt({outcome:'claim_review',facilityId:'hospital',claimId:'claim',claimStatus:'pending'},selected)).toBe(true);
 expect(isExactClaimReceipt({outcome:'claim_review',facilityId:'hospital',claimId:'wrong',claimStatus:'pending'},selected)).toBe(false);
 const evidence={id:'evidence',organization_id:'org',facility_id:'hospital',facility_claim_id:'claim',uploaded_by:'actor',storage_path:'new'};
 await expect(confirmClaimEvidence(query([evidence]),'org','actor',selected,'new')).resolves.toBeUndefined();
 await expect(confirmClaimEvidence(query([{...evidence,uploaded_by:'other'}]),'org','actor',selected,'new')).rejects.toMatchObject({code:'SUBMISSION_UNCERTAIN'});
});
test('transport failure during evidence readback is uncertain, never retryable',async()=>{
 const client={from:()=>{throw Error('transport failed');}};
 await expect(confirmClaimEvidence(client,'org','actor',{...candidate,additionalClaim:claim},'new')).rejects.toMatchObject({code:'SUBMISSION_UNCERTAIN'});
});
test('new, existing and first-claim receipts must match exact decision outcome and candidate',()=>{
 const first={id:'hospital',action:'claim'};
 expect(isExactClaimReceipt({outcome:'claim_review',facilityId:'hospital',claimId:'claim',claimStatus:'pending'},first)).toBe(true);
 expect(isExactClaimReceipt({outcome:'claim_review',facilityId:'foreign',claimId:'claim',claimStatus:'pending'},first)).toBe(false);
 expect(isExactClaimReceipt({outcome:'claim_review',facilityId:'hospital',claimId:null,claimStatus:'pending'},first)).toBe(false);
 expect(isExactClaimReceipt({outcome:'verification_pending',facilityId:'new',verificationStatus:'pending',claimId:null,claimStatus:null},null)).toBe(true);
 expect(isExactClaimReceipt({outcome:'verification_pending',facilityId:'new',verificationStatus:'verified'},null)).toBe(false);
 expect(isExactClaimReceipt({outcome:'existing',facilityId:'hospital'},first)).toBe(true);
 expect(isExactClaimReceipt({outcome:'existing',facilityId:'foreign'},first)).toBe(false);
});
test('new registration exact persisted evidence ownership is required',async()=>{
 const receipt={facilityId:'new',outcome:'verification_pending'};
 const evidence={id:'evidence',organization_id:'org',facility_id:'new',facility_claim_id:null,uploaded_by:'actor',storage_path:'new.pdf'};
 await expect(confirmHospitalSubmissionEvidence(query([evidence]),'org','actor',receipt,'new.pdf')).resolves.toBeUndefined();
 await expect(confirmHospitalSubmissionEvidence(query([{...evidence,facility_claim_id:'claim'}]),'org','actor',receipt,'new.pdf')).rejects.toMatchObject({code:'SUBMISSION_UNCERTAIN'});
 await expect(confirmHospitalSubmissionEvidence(query([]),'org','actor',receipt,'new.pdf')).rejects.toMatchObject({code:'SUBMISSION_UNCERTAIN'});
});
