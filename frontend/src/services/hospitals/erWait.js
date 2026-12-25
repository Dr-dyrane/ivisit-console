import { supabase } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
import { withAudit } from '../supabaseHelpers';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_INT=2147483647;
const known=value=>typeof value==='number' && Number.isInteger(value) && value>=0 && value<=MAX_INT;
const fail=(code,message)=>Object.assign(new Error(message),{code});

export function parseERWait(value) {
  const text=String(value??'').trim();
  if (!/^\d{1,10}$/.test(text)) return null;
  const minutes=Number(text);
  return known(minutes)?minutes:null;
}

// Preserve the hospital editor's existing role boundary. The source RPC
// additionally authorizes same-org dispatchers, but this UI does not broaden
// hospital management permissions.
export const canEditERWait=role=>['admin','org_admin'].includes(role);

const coherentBedState=snapshot=>snapshot && (snapshot.providerType==null || snapshot.providerType==='hospital') &&
  known(snapshot.total) && known(snapshot.available) && known(snapshot.icu) &&
  snapshot.total>=snapshot.available && snapshot.available>=snapshot.icu &&
  typeof snapshot.status==='string' && snapshot.status.trim()!=='' &&
  !(snapshot.status==='available'&&snapshot.available===0) &&
  !(snapshot.status==='full'&&snapshot.available>0);

export function validateERWaitChange(snapshot,next) {
  if (!coherentBedState(snapshot)) return 'Current bed counts or status need reconciliation before updating the ER wait.';
  const minutes=parseERWait(next);
  if (minutes===null) return 'Enter a whole number of minutes of zero or more.';
  // A missing legacy display value may be repaired by the canonical writer.
  if (minutes===snapshot.minutes && snapshot.waitText===`${minutes} mins`) return 'Enter a different wait time.';
  return null;
}

// Canonical source: 20260219000800_emergency_logic.sql:2119–2191.
// The RPC's other nullable parameters preserve the current locked row. The
// 00200 normalization trigger may repair inconsistent counts/status, so the
// workflow explicitly requires coherent inventory before performing a wait-only edit.
export async function loadERWait(hospitalId) {
  if (!UUID.test(hospitalId||'')) throw fail('facility_required','Select a hospital first.');
  const actor=await getCurrentUser({force:true,quiet:true});
  if (!actor?.id || !canEditERWait(actor.role) || (actor.role==='org_admin'&&!actor.organization_id)) {
    throw fail('facility_denied','You do not have permission to report this hospital’s ER wait.');
  }
  let query=supabase.from('hospitals')
    .select('id,name,organization_id,emergency_wait_time_minutes,wait_time,total_beds,available_beds,icu_beds_available,status,provider_type,updated_at')
    .eq('id',hospitalId);
  if (actor.role==='org_admin') query=query.eq('organization_id',actor.organization_id);
  const {data,error}=await query.single();
  if (error || !data || data.id!==hospitalId ||
      (actor.role==='org_admin'&&data.organization_id!==actor.organization_id)) {
    throw fail('facility_denied','The hospital could not be verified.');
  }
  return {hospitalId:data.id,name:data.name,organizationId:data.organization_id??null,
    actorId:actor.id,role:actor.role,minutes:known(data.emergency_wait_time_minutes)?data.emergency_wait_time_minutes:null,
    waitText:data.wait_time??null,total:data.total_beds,available:data.available_beds,
    icu:data.icu_beds_available,status:data.status,providerType:data.provider_type??null,updatedAt:data.updated_at??null};
}

const identityMatches=(a,b)=>['hospitalId','organizationId','actorId','role'].every(key=>a[key]===b[key]);
const sameReview=(a,b)=>identityMatches(a,b)&&
  ['minutes','waitText','total','available','icu','status','providerType','updatedAt'].every(key=>a[key]===b[key]);

export async function checkERWait({snapshot,next}) {
  const latest=await loadERWait(snapshot.hospitalId);
  if (!identityMatches(snapshot,latest)) throw fail('facility_changed','The hospital or your permissions changed.');
  const requested=parseERWait(next);
  const confirmed=requested!==null && !validateERWaitChange(snapshot,next) &&
    coherentBedState(latest) && latest.minutes===requested && latest.waitText===`${requested} mins`;
  return {confirmed,latest};
}

export async function changeERWait({snapshot,next}) {
  const problem=validateERWaitChange(snapshot,next);
  if (problem) throw fail('invalid_wait',problem);
  const requested=parseERWait(next);
  let fresh;
  try {fresh=await loadERWait(snapshot.hospitalId);}
  catch (_) {throw fail('stale_wait','The current hospital report could not be checked. Reload before saving.');}
  if (!sameReview(snapshot,fresh)||validateERWaitChange(fresh,next)) {
    throw fail('stale_wait','The hospital report changed. Reload and review the latest wait.');
  }
  try {
    const latest=await withAudit('hospital.update','hospital',async()=>{
      // Never send the reviewed inventory back. A patient's reservation
      // may change after the preflight; SQL COALESCE uses the newly locked row.
      const {data,error}=await supabase.rpc('update_hospital_availability',{
        hospital_id:snapshot.hospitalId,beds_available:null,er_wait_time:requested,p_status:null,ambulance_count:null,
      });
      if(error||data!==true) throw fail('unknown_receipt','The wait report was not confirmed.');
      const verified=await checkERWait({snapshot,next:requested});
      if(!verified.confirmed) throw fail('unknown_receipt','The saved wait could not be confirmed.');
      return {...verified.latest,id:snapshot.hospitalId};
    },{hospital_id:snapshot.hospitalId,fields:['emergency_wait_time_minutes','wait_time']});
    return {confirmed:true,latest};
  }catch(_){
    // A timeout or rejected receipt may conceal a committed write. Recovery
    // uses checkERWait only. Never automatically repeat a mutation.
    throw fail('save_unconfirmed','The wait report could not be confirmed. Check the current wait before making another change.');
  }
}
