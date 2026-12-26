const denied=()=>{throw new Error('Retirement review is unavailable or changed.');};
const reasonValid=note=>typeof note==='string'&&note.trim().length>0&&note.trim().length<=500;
const tokenValid=token=>typeof token==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token);
export const retirementCommands=['list_hospital_retirement_reviews','request_hospital_retirement_review','resolve_hospital_retirement_review','approve_hospital_retirement_review'];
const rows=(world,key)=>world[key]||[];
const zeroInventory=value=>typeof value==='number'?value===0:!!value&&typeof value==='object'&&!Array.isArray(value)&&Object.values(value).every(zeroInventory);
function blockers(world,hospital,strict){
 const id=hospital.id, fleet=rows(world,'ambulances').filter(x=>x.hospital_id===id), fleetIds=new Set(fleet.map(x=>x.id));
 const clinical=rows(world,'emergency_requests').filter(x=>x.hospital_id===id||fleetIds.has(x.ambulance_id));
 const active=clinical.filter(x=>!['completed','cancelled'].includes(x.status)||x.card_bed_hold_intent_id||!['paid','completed','refunded','failed','declined'].includes(x.payment_status));
 const requestIds=new Set(clinical.map(x=>x.id));
 const matches=x=>x.hospital_id===id||x.facility_id===id||requestIds.has(x.emergency_request_id)||requestIds.has(x.request_id)||x.metadata?.hospital_id===id||x.metadata?.facility_id===id;
 if(!strict)return active.length+fleet.length+rows(world,'doctors').filter(matches).length+rows(world,'visits').filter(x=>matches(x)&&!['completed','cancelled'].includes(x.status)).length+rows(world,'organization_facility_claims').filter(x=>matches(x)&&!['approved','rejected','withdrawn'].includes(x.status)).length+rows(world,'payments').filter(x=>matches(x)&&!['completed','refunded','failed','declined'].includes(x.status)).length;
 const counts={
  clinical_requests:clinical.length, clinical_transitions:rows(world,'emergency_responder_assignments').filter(x=>matches(x)||fleetIds.has(x.ambulance_id)).length,
  visits:rows(world,'visits').filter(matches).length, fleet:fleet.length, doctors:rows(world,'doctors').filter(matches).length,
  payments:rows(world,'payments').filter(matches).length, insurance:rows(world,'insurance').filter(matches).length,
  ledger:rows(world,'ledger_entries').filter(matches).length,
  unresolved_claim:rows(world,'organization_facility_claims').filter(x=>matches(x)&&['pending','changes_requested'].includes(x.status)).length,
  unknown_or_nonzero_capacity:([hospital.total_beds,hospital.available_beds,hospital.icu_beds_available,hospital.ambulances_count].every(x=>x===0)&&zeroInventory(hospital.bed_availability))?0:1,
  duplicate_identity:rows(world,'hospitals').filter(x=>x.id!==id&&x.name===hospital.name&&x.address===hospital.address).length
 };
 return counts;
}
export function handleDemoRetirement(command,p,actor,world){
 const admin=actor.role==='admin',org=actor.role==='org_admin'&&actor.organization_id;
 if(!actor.is_active||(!admin&&!org)||org&&!rows(world,'organizations').some(o=>o.id===org&&o.is_active&&o.verification_status==='verified'))return denied();
 const records=world.hospital_retirement_reviews ||= [];
 const find=id=>world.hospitals.find(h=>h.id===id);
 const owned=r=>find(r.hospital_id)?.organization_id===r.organization_id;
 if(command==='list_hospital_retirement_reviews')return records.filter(r=>r.state==='pending'&&(admin||r.organization_id===actor.organization_id&&owned(r))).map(r=>({
  approval_type:'hospital_retirement',request_id:r.request_id,hospital_id:r.hospital_id,facility_name:find(r.hospital_id)?.name||null,
  organization_id:r.organization_id,requested_at:r.requested_at,reason:r.reason,
  ownership_changed:!owned(r),approval_available:admin&&owned(r)&&!find(r.hospital_id)?.retired_at
 }));
 if(!tokenValid(p.token)||!reasonValid(p.note))return denied();
 const h=find(p.hid),record=records.find(r=>r.request_id===p.token),note=p.note.trim();
 if(!h)return denied();
 if(command==='request_hospital_retirement_review'){
  if(!org||p.expected_org!==org||h.organization_id!==org||h.verification_status!=='verified')return denied();
  if(record){
   if(record.hospital_id!==h.id||record.organization_id!==org||record.actor_id!==actor.id||record.reason!==note)return denied();
   return {state:record.state,request_id:p.token,approval_available:false};
  }
  if(h.retired_at||records.some(r=>r.hospital_id===h.id&&r.state==='pending'))return denied();
  if(blockers(world,h,false))return {state:'blocked',approval_available:false,blockers:{additional_proof_required:true}};
  records.push({request_id:p.token,hospital_id:h.id,organization_id:org,actor_id:actor.id,requested_at:new Date().toISOString(),reason:note,state:'pending'});
  return {state:'pending',request_id:p.token,approval_available:false};
 }
 if(!record||record.hospital_id!==h.id)return denied();
 if(command==='resolve_hospital_retirement_review'){
  const state=p.decision==='decline'&&admin?'declined':p.decision==='withdraw'&&org===record.organization_id&&owned(record)?'withdrawn':null;
  if(!state)return denied();
  if(record.state===state&&record.resolution_note===note)return {state,request_id:p.token};
  if(record.state!=='pending')return denied();
  Object.assign(record,{state,resolution_note:note,resolved_at:new Date().toISOString()});
  return {state,request_id:p.token};
 }
 if(command!=='approve_hospital_retirement_review'||!admin||!owned(record))return denied();
 if(record.state==='retired'&&h.retired_at&&record.resolution_note===note)return {state:'retired',request_id:p.token,idempotent:true};
 if(record.state!=='pending'||h.retired_at||h.verification_status!=='verified')return denied();
 const proof=blockers(world,h,true);
 if(Object.values(proof).some(Boolean))return {state:'blocked',request_id:p.token,blockers:proof};
 const retired_at=new Date().toISOString();
 Object.assign(h,{retired_at,updated_at:retired_at,status:'offline',booking_eligible:false,dispatch_eligible:false,emergency_eligible:false});
 Object.assign(record,{state:'retired',resolution_note:note,resolved_at:retired_at});
 return {state:'retired',request_id:p.token,idempotent:false};
}
