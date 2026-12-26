// Synthetic review adapter only. App owns actual RPC contract; no live requests.
const fixtureId = /^00000000-1111-4000-8000-\d{12}$/;
const pending = new Map();
// A LAN-only Demo can run in a non-secure context without crypto.randomUUID.
// Its token never leaves this in-memory fixture; a monotonic ID is sufficient.
let sequence=0;
const nextDemoRequestId=()=>globalThis.crypto?.randomUUID?.()||`demo-retirement-${++sequence}`;
const roles = ['admin','org_admin'];
const allowed = (principal) => Boolean(principal && roles.includes(principal.role) && (principal.role==='admin'||fixtureId.test(principal.orgId||'')));
export const canRequestDemoRetirement=(principal,hospital)=> Boolean(allowed(principal)&&principal.role==='org_admin'&&!hospital?.retired_at&&fixtureId.test(hospital?.id||'')&&hospital.organization_id===principal.orgId);
export const listDemoRetirementReviews = principal => allowed(principal) ? [...pending.values()].filter(r=>r.state==='pending'&&(principal.role==='admin'||r.organization_id===principal.orgId)).map(r=>({...r})) : [];
export const requestDemoRetirement=(principal,hospital,reason)=>{
 if(!canRequestDemoRetirement(principal,hospital))throw Error('Not available for this facility');
 if(!reason?.trim()||reason.trim().length>500)throw Error('Enter a reason');
 const existing=listDemoRetirementReviews(principal).find(r=>r.hospital_id===hospital.id);
 if(existing)return {state:'pending',request:existing};
 // Fixed synthetic scenario: Northside has active care/fleet; idle fixture
 // hospitals demonstrate the intent workflow only, not actual dependency proof.
 if(Number(hospital.ambulances_count)>0 || hospital.id.endsWith('000000000003'))return {state:'blocked'};
 const request={approval_type:'hospital_retirement',request_id:nextDemoRequestId(),hospital_id:hospital.id,facility_name:hospital.name,organization_id:principal.orgId,requested_at:new Date().toISOString(),reason:reason.trim(),approval_available:false,state:'pending'};
 pending.set(request.request_id,request); return {state:'pending',request:{...request}};
};
export const resolveDemoRetirement=(principal,id,decision,reason)=>{
 const row=pending.get(id);
 if(!allowed(principal)||!row||row.state!=='pending'||!reason?.trim()||reason.trim().length>500)throw Error('Unavailable decision');
 if(!((principal.role==='admin'&&decision==='decline')||(principal.role==='org_admin'&&decision==='withdraw'&&principal.orgId===row.organization_id)))throw Error('Unavailable decision');
 const state=decision==='decline'?'declined':'withdrawn';
 pending.set(id,{...row,state}); return {state};
};
export const clearDemoRetirementReviews=()=>pending.clear();
