import { supabase } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
import { applyQueryAbortSignal, throwIfQueryAborted } from '../queryAbort';
import { TABLE_NAME, ORGANIZATION_OPERATOR_ROLES } from './constants';
import { isValidUUID } from '../../lib/utils';
import { applyEmergencyRequestScope } from './requestScope';

// Ivi's review evidence uses exactly the Today pending-approval predicate and
// existing request scope. No patient snapshot, location, names, or payment data.
export async function getReviewRequestEvidence({ expectedScope, abortSignal } = {}) {
  throwIfQueryAborted(abortSignal);
  const user = await getCurrentUser({ force: true, quiet: true });
  throwIfQueryAborted(abortSignal);
  const permitted = ['admin', 'org_admin', 'provider', 'dispatcher'];
  if (!user?.id || user.is_active === false || !permitted.includes(user.role) ||
      user.id !== expectedScope?.id || user.role !== expectedScope?.role ||
      (user.organization_id || null) !== (expectedScope?.organization_id || null)) {
    return { availability: 'denied' };
  }
  if (ORGANIZATION_OPERATOR_ROLES.has(user.role) &&
      (!isValidUUID(user.organization_id) || !Array.isArray(user.hospital_ids))) {
    return { availability: 'denied' };
  }
  let query = supabase.from(TABLE_NAME)
    .select('id,display_id,service_type,status,created_at,ambulance_id,responder_id', { count: 'exact' });
  query = applyEmergencyRequestScope(query, user);
  query = query.eq('status', 'pending_approval');
  query = query.order('created_at', { ascending: true, nullsFirst: false }).order('id', { ascending: true }).limit(100);
  query = applyQueryAbortSignal(query, abortSignal);
  const { data, count, error } = await query;
  throwIfQueryAborted(abortSignal);
  if (error) {
    if (String(error.code) === '42501' || [401, 403].includes(Number(error.status))) return { availability: 'denied' };
    throw error;
  }
  if (!Number.isSafeInteger(count) || count < 0 || !Array.isArray(data)) throw new Error('Review queue unavailable');
  // The response could be partial. A count matching the row count is not enough
  // unless every row has the same predicate, a unique UUID, and allowed identity.
  const rows = data.filter(row => row?.status === 'pending_approval' && isValidUUID(row.id)).map(row => ({
    id: row.id,
    displayId: typeof row.display_id === 'string' && /^[A-Za-z0-9-]{1,48}$/.test(row.display_id) ? row.display_id : null,
    serviceType: SUPPORTED_REVIEW_TYPES.has(row.service_type) ? row.service_type : null,
    status: row.status,
    createdAt: row.created_at,
    unitAssigned: Boolean(row.ambulance_id),
    responderAssigned: Boolean(row.responder_id),
  }));
  const complete = count === rows.length && rows.length === data.length &&
    new Set(rows.map(row => row.id)).size === rows.length;
  return { availability: 'available', count, complete, rows, observedAt: new Date().toISOString() };
}


// Completed rides are not the pending review queue. Read only the existing
// scoped ambulance lifecycle; never infer completion from updated_at.
export async function getCompletedRideEvidence({ expectedScope, abortSignal } = {}) {
  throwIfQueryAborted(abortSignal);
  const user = await getCurrentUser({ force: true, quiet: true });
  throwIfQueryAborted(abortSignal);
  if (!user?.id || user.is_active === false || !['admin','org_admin','provider','dispatcher'].includes(user.role) ||
      user.id !== expectedScope?.id || user.role !== expectedScope?.role ||
      (user.organization_id || null) !== (expectedScope?.organization_id || null) ||
      (ORGANIZATION_OPERATOR_ROLES.has(user.role) &&
       (!isValidUUID(user.organization_id) || !Array.isArray(user.hospital_ids)))) return {availability:'denied'};
  let query = supabase.from(TABLE_NAME).select('id,display_id,status,service_type,completed_at,patient_full_name:patient_snapshot->>fullName,patient_full_name_legacy:patient_snapshot->>full_name', {count:'exact'});
  query = applyEmergencyRequestScope(query,user);
  query = query.eq('status','completed').eq('service_type','ambulance');
  query = query.order('completed_at',{ascending:false,nullsFirst:false}).order('id',{ascending:true}).limit(5);
  const {data,count,error}=await applyQueryAbortSignal(query,abortSignal);
  throwIfQueryAborted(abortSignal);
  if(error){if(String(error.code)==='42501'||[401,403].includes(Number(error.status)))return {availability:'denied'};throw error;}
  if(!Number.isSafeInteger(count)||count<0||!Array.isArray(data)||data.length!==Math.min(count,5)||
    data.some(row=>!isValidUUID(row.id)||row.status!=='completed'||row.service_type!=='ambulance')||
    new Set(data.map(row=>row.id)).size!==data.length)throw new Error('Completed ride evidence unavailable');
  const observedAt=new Date().toISOString();
  const timestamp=row=>Date.parse(row.completed_at);
  const dated=data.filter(row=>Number.isFinite(timestamp(row))&&timestamp(row)<=Date.parse(observedAt));
  if(dated.length!==data.length)return {availability:'available',count,rows:[],unrankable:true,observedAt};
  const latest=dated.length?Math.max(...dated.map(timestamp)):null;
  const rows=dated.filter(row=>timestamp(row)===latest).map(row=>({
    id:row.id,displayId:typeof row.display_id==='string'&&/^[A-Za-z0-9-]{1,48}$/.test(row.display_id)?row.display_id:null,
    completedAt:row.completed_at,
    // In-memory UI only; never sent to the interpreter or guide archive.
    patientName:typeof (row.patient_full_name||row.patient_full_name_legacy)==='string'?(row.patient_full_name||row.patient_full_name_legacy).slice(0,100):null,
  }));
  return {availability:'available',count,rows,observedAt,moreTies:count>data.length&&rows.length===data.length};
}

const SUPPORTED_REVIEW_TYPES = new Set(['ambulance', 'bed', 'booking']);

// Ivi's synthetic dispatch picker is a narrow projection of the same request
// scope; no patient names, locations or contact details leave this query.
export async function listIviDispatchRequests({expectedScope,abortSignal}={}){
  throwIfQueryAborted(abortSignal);
  const user=await getCurrentUser({force:true,quiet:true});
  throwIfQueryAborted(abortSignal);
  if(!user?.id||user.is_active===false||!['admin','org_admin','dispatcher'].includes(user.role)||
    user.id!==expectedScope?.id||user.role!==expectedScope?.role||
    (user.organization_id||null)!==(expectedScope?.organization_id||null)||
    (user.role!=='admin'&&(!isValidUUID(user.organization_id)||!Array.isArray(user.hospital_ids))))return {availability:'denied'};
  let query=supabase.from(TABLE_NAME).select('id,display_id,status,service_type,payment_status,ambulance_id,current_responder_assignment_id',{count:'exact'});
  query=applyEmergencyRequestScope(query,user);
  query=query.eq('service_type','ambulance').eq('status','in_progress').in('payment_status',['paid','completed']).is('ambulance_id',null).is('current_responder_assignment_id',null).order('created_at',{ascending:true}).order('id',{ascending:true}).limit(4);
  const {data,count,error}=await applyQueryAbortSignal(query,abortSignal);
  throwIfQueryAborted(abortSignal);
  if(error)throw error;
  if(!Array.isArray(data)||!Number.isSafeInteger(count)||count<0||data.length!==Math.min(count,4)||
   data.some(row=>!isValidUUID(row.id)||row.service_type!=='ambulance'||row.status!=='in_progress'||!['paid','completed'].includes(row.payment_status)||row.ambulance_id||row.current_responder_assignment_id)||
   new Set(data.map(row=>row.id)).size!==data.length)throw new Error('Dispatch queue unavailable');
  return {availability:'available',count,rows:data.map(row=>({id:row.id,label:typeof row.display_id==='string'&&/^[A-Za-z0-9-]{1,48}$/.test(row.display_id)?row.display_id:'Ambulance request'}))};
}
