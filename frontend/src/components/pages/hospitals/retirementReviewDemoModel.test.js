import {canRequestDemoRetirement,listDemoRetirementReviews,requestDemoRetirement,resolveDemoRetirement,clearDemoRetirementReviews} from './retirementReviewDemoModel';
const id=n=>'00000000-1111-4000-8000-'+String(n).padStart(12,'0');
const owner={role:'org_admin',orgId:id(2)},other={role:'org_admin',orgId:id(8)},admin={role:'admin'},viewer={role:'viewer'};
const hospital={id:id(91),name:'Idle fixture',organization_id:id(2),ambulances_count:0};
beforeEach(()=>{clearDemoRetirementReviews();Object.defineProperty(globalThis,'crypto',{configurable:true,value:{randomUUID:jest.fn(()=>id(999))}});});
test('only own synthetic org-admin requests; active commitments block',()=>{
 expect(canRequestDemoRetirement(owner,hospital)).toBe(true);
 for(const principal of [other,admin,viewer])expect(canRequestDemoRetirement(principal,hospital)).toBe(false);
 expect(canRequestDemoRetirement(owner,{...hospital,id:'live-id'})).toBe(false);
 expect(requestDemoRetirement(owner,{...hospital,ambulances_count:2},'Review')).toEqual({state:'blocked'});
 expect(listDemoRetirementReviews(owner)).toEqual([]);
});
test('typed request visible to owner and platform but not unrelated roles; no approval allowed',()=>{
 const {request}=requestDemoRetirement(owner,hospital,'Review');
 expect(request.approval_type).toBe('hospital_retirement');expect(request.approval_available).toBe(false);
 expect(listDemoRetirementReviews(owner)).toEqual([request]);expect(listDemoRetirementReviews(admin)).toEqual([request]);
 expect(listDemoRetirementReviews(other)).toEqual([]);expect(listDemoRetirementReviews(viewer)).toEqual([]);
 expect(()=>resolveDemoRetirement(admin,request.request_id,'approve','Reason')).toThrow();
 expect(()=>resolveDemoRetirement(other,request.request_id,'withdraw','Reason')).toThrow();
 expect(resolveDemoRetirement(admin,request.request_id,'decline','Reason')).toEqual({state:'declined'});
 expect(listDemoRetirementReviews(owner)).toEqual([]);
});
test('owner withdraw and repeated request retain pending identity',()=>{
 const {request}=requestDemoRetirement(owner,hospital,'Review');
 expect(requestDemoRetirement(owner,hospital,'Another reason').request.request_id).toBe(request.request_id);
 expect(()=>resolveDemoRetirement(owner,request.request_id,'decline','Reason')).toThrow();
 expect(resolveDemoRetirement(owner,request.request_id,'withdraw','Reason')).toEqual({state:'withdrawn'});
 expect(listDemoRetirementReviews(admin)).toEqual([]);
});
test('isolated LAN preview does not require secure-context randomUUID',()=>{
 Object.defineProperty(globalThis,'crypto',{configurable:true,value:{}});
 const first=requestDemoRetirement(owner,hospital,'Review').request;
 expect(first.request_id).toMatch(/^demo-retirement-\d+$/);
 resolveDemoRetirement(owner,first.request_id,'withdraw','Reason');
 const second=requestDemoRetirement(owner,hospital,'Review again').request;
 expect(second.request_id).not.toBe(first.request_id);
});
