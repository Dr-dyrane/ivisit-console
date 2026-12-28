import { supabase } from '../../lib/supabase';
import { getCurrentUser, applyAuthFilter } from '../authService';
import { withRetry } from '../supabaseHelpers';
import {
  buildLatestPaymentMap,
  normalizeEmergencyRequestRow,
} from '../../utils/emergencyRequestMapper';
import { applyQueryAbortSignal, throwIfQueryAborted } from '../queryAbort';
import { TABLE_NAME, ORGANIZATION_OPERATOR_ROLES, EMERGENCY_AUTH_SCOPE, EMERGENCY_REQUEST_SORT_FIELDS } from './constants';
import { isValidUUID } from '../../lib/utils';

function applyEmergencyListFilters(query, filter = {}) {
  if (Array.isArray(filter.status)) {
    if (filter.status.length > 0) {
      query = query.in('status', filter.status);
    }
  } else if (filter.status) {
    query = query.eq('status', filter.status);
  }

  if (filter.responder_id) {
    query = query.eq('responder_id', filter.responder_id);
  }
  if (filter.user_id) {
    query = query.eq('user_id', filter.user_id);
  }
  if (filter.hospital_id) {
    query = query.eq('hospital_id', filter.hospital_id);
  }
  if (filter.ambulance_id) {
    query = query.eq('ambulance_id', filter.ambulance_id);
  }
  if (filter.service_type) {
    query = query.eq('service_type', filter.service_type);
  }
  if (filter.search) {
    const term = String(filter.search).replace(/,/g, ' ').trim();
    if (term) {
      query = query.or(`display_id.ilike.%${term}%,service_type.ilike.%${term}%,hospital_name.ilike.%${term}%,responder_name.ilike.%${term}%`);
    }
  }
  if (filter.date_from) {
    query = query.gte('created_at', filter.date_from);
  }
  if (filter.date_to) {
    query = query.lte('created_at', filter.date_to);
  }

  return query;
}

function applyEmergencyKpiFilter(query, kpiFilter) {
  if (kpiFilter === 'ambulance') return query.eq('service_type', 'ambulance');
  if (kpiFilter === 'bed') return query.eq('service_type', 'bed');
  if (kpiFilter === 'booking') return query.eq('service_type', 'booking');
  if (kpiFilter === 'pending') return query.eq('status', 'pending_approval');
  if (kpiFilter === 'inProgress') return query.eq('status', 'in_progress');
  if (kpiFilter === 'active') return query.in('status', ['pending_approval', 'in_progress', 'accepted', 'arrived']);
  return query;
}

export function applyEmergencyRequestScope(query, user) {
  const organizationId = user?.organization_id;
  const hasResolvedHospitalScope = Array.isArray(user?.hospital_ids);

  if (
    ORGANIZATION_OPERATOR_ROLES.has(user?.role)
    && isValidUUID(organizationId)
    && hasResolvedHospitalScope
  ) {
    const hospitalIds = user.hospital_ids.filter(isValidUUID);

    if (hospitalIds.length === 0) {
      return query.eq('dispatch_organization_id', organizationId);
    }

    return query.or(
      `hospital_id.in.(${hospitalIds.join(',')}),dispatch_organization_id.eq.${organizationId}`
    );
  }

  return applyAuthFilter(query, user, EMERGENCY_AUTH_SCOPE);
}

export async function getEmergencyPageExactCount(filter = {}, user, abortSignal) {
  return withRetry(async () => {
    throwIfQueryAborted(abortSignal);
    let query = supabase.from(TABLE_NAME).select('*', { count: 'exact', head: true });
    query = applyEmergencyRequestScope(query, user);
    query = applyEmergencyListFilters(query, filter);
    query = applyEmergencyKpiFilter(query, filter.kpiFilter);
    query = applyQueryAbortSignal(query, abortSignal);

    const { count, error } = await query;
    throwIfQueryAborted(abortSignal);
    if (error) throw error;
    if (!Number.isSafeInteger(count) || count < 0) throw new Error("Request count unavailable");
    return count;
  });
}

// Ivi's review evidence uses exactly the Today pending-approval predicate and
// existing request scope. No patient snapshot, location, names, or payment data.
export async function getReviewRequestEvidence({ expectedScope, abortSignal } = {}) {
  throwIfQueryAborted(abortSignal);
  const user = await getCurrentUser({ force: true, quiet: true });
  throwIfQueryAborted(abortSignal);
  const permitted = ['admin', 'org_admin', 'provider', 'dispatcher'];
  if (!user?.id || !permitted.includes(user.role) ||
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
  query = applyEmergencyListFilters(query, { status: 'pending_approval' });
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
  if (!user?.id || !['admin','org_admin','provider','dispatcher'].includes(user.role) ||
      user.id !== expectedScope?.id || user.role !== expectedScope?.role ||
      (user.organization_id || null) !== (expectedScope?.organization_id || null) ||
      (ORGANIZATION_OPERATOR_ROLES.has(user.role) &&
       (!isValidUUID(user.organization_id) || !Array.isArray(user.hospital_ids)))) return {availability:'denied'};
  let query = supabase.from(TABLE_NAME).select('id,display_id,status,service_type,completed_at,patient_full_name:patient_snapshot->>fullName,patient_full_name_legacy:patient_snapshot->>full_name', {count:'exact'});
  query = applyEmergencyRequestScope(query,user);
  query = applyEmergencyListFilters(query,{status:'completed',service_type:'ambulance'});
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

export async function getEmergencyRequestsPageStats(filter = {}, user, quiet = false, abortSignal) {
  try {
    throwIfQueryAborted(abortSignal);
    const scopedUser = user || await getCurrentUser();
    throwIfQueryAborted(abortSignal);
    const baseFilter = { ...filter, kpiFilter: undefined, status: undefined };

    const [
      total,
      pending,
      active,
      bed,
      ambulance,
      booking,
      inProgress,
      accepted,
      arrived,
      completed,
      cancelled,
      mine,
    ] = await Promise.all([
      getEmergencyPageExactCount(baseFilter, scopedUser, abortSignal),
      getEmergencyPageExactCount({ ...baseFilter, status: 'pending_approval' }, scopedUser, abortSignal),
      getEmergencyPageExactCount({ ...baseFilter, kpiFilter: 'active' }, scopedUser, abortSignal),
      getEmergencyPageExactCount({ ...baseFilter, service_type: 'bed' }, scopedUser, abortSignal),
      getEmergencyPageExactCount({ ...baseFilter, service_type: 'ambulance' }, scopedUser, abortSignal),
      getEmergencyPageExactCount({ ...baseFilter, service_type: 'booking' }, scopedUser, abortSignal),
      getEmergencyPageExactCount({ ...baseFilter, status: 'in_progress' }, scopedUser, abortSignal),
      getEmergencyPageExactCount({ ...baseFilter, status: 'accepted' }, scopedUser, abortSignal),
      getEmergencyPageExactCount({ ...baseFilter, status: 'arrived' }, scopedUser, abortSignal),
      getEmergencyPageExactCount({ ...baseFilter, status: 'completed' }, scopedUser, abortSignal),
      getEmergencyPageExactCount({ ...baseFilter, status: 'cancelled' }, scopedUser, abortSignal),
      scopedUser?.id
        ? getEmergencyPageExactCount({ ...baseFilter, responder_id: scopedUser.id }, scopedUser, abortSignal)
        : Promise.resolve(0),
    ]);

    return {
      total,
      active,
      pending,
      pending_approval: pending,
      bed,
      ambulance,
      booking,
      inProgress,
      accepted,
      arrived,
      completed,
      cancelled,
      mine,
      // ADOPT-31: the AnalyticsModal Status phase reads analytics.byStatus.
      // Same exact server counts as above -- no extra queries, no new keys
      // invented. emergency_requests has no priority column, so no priority
      // distribution is fabricated for the Priority phase.
      byStatus: {
        pending_approval: pending,
        in_progress: inProgress,
        accepted,
        arrived,
        completed,
        cancelled,
      },
    };
  } catch (error) {
    if (!quiet) {
      console.error('Error fetching emergency requests page stats:', error);
    }
    throw error;
  }
}

async function getLatestPaymentMapForRequests(rows, abortSignal) {
  const requestIds = (rows || []).map((row) => row.id).filter(Boolean);
  if (requestIds.length === 0) return new Map();

  const data = await withRetry(async () => {
    throwIfQueryAborted(abortSignal);
    let query = supabase
      .from('payments')
      .select('id,emergency_request_id,payment_method,status,amount,currency,created_at')
      .in('emergency_request_id', requestIds)
      .order('created_at', { ascending: false });
    query = applyQueryAbortSignal(query, abortSignal);
    const result = await query;
    throwIfQueryAborted(abortSignal);

    if (result.error) throw result.error;
    return result.data || [];
  });
  return buildLatestPaymentMap(data);
}

// Search and Requests share the same authorization and payment normalization.
export async function searchEmergencyRequestRows(term, limit) {
  const user = await getCurrentUser();
  const safeTerm = String(term ?? '').replace(/,/g, ' ').trim();
  if (!safeTerm) return [];
  let query = supabase.from(TABLE_NAME).select('id,display_id,service_type,hospital_id,hospital_name,status,created_at,updated_at,bed_type,specialty,ambulance_type,payment_method_id,payment_status,user_id,patient_full_name:patient_snapshot->>fullName,patient_full_name_legacy:patient_snapshot->>full_name,patient_username:patient_snapshot->>username');
  query = applyEmergencyRequestScope(query, user);
  const { data, error } = await query.or(`service_type.ilike.%${safeTerm}%,hospital_name.ilike.%${safeTerm}%,status.ilike.%${safeTerm}%,display_id.ilike.%${safeTerm}%`).order('updated_at', { ascending: false, nullsFirst: false }).order('id', { ascending: true }).limit(limit);
  if (error) throw error;
  const payments = await getLatestPaymentMapForRequests(data || []);
  return (data || []).map(row => normalizeEmergencyRequestRow({
    ...row,
    patient_name: row.patient_full_name || row.patient_full_name_legacy || row.patient_username || row.patient_name,
  }, payments.get(row.id)));
}

export async function getEmergencyRequests(filter) {
  try {
    const user = await getCurrentUser();

    return await withRetry(async () => {
      let query = supabase.from(TABLE_NAME).select('*');
      query = applyEmergencyRequestScope(query, user);
      query = applyEmergencyListFilters(query, filter);
      query = query.order('created_at', { ascending: false });

      if (filter?.limit) {
        query = query.limit(filter.limit);
      }
      if (filter?.offset) {
        query = query.range(filter.offset, filter.offset + (filter.limit || 10) - 1);
      }

      const { data, error } = await query;
      if (error) throw error;
      return data || [];
    });
  } catch (error) {
    if (!filter?.quiet) {
      console.error('Error fetching emergency requests:', error);
    }
    throw error;
  }
}

export async function getEmergencyRequestsPage(filter = {}) {
  try {
    const abortSignal = filter?.abortSignal;
    throwIfQueryAborted(abortSignal);
    const user = await getCurrentUser();
    throwIfQueryAborted(abortSignal);

    if (filter.kpiFilter === 'mine') {
      filter = { ...filter, responder_id: user?.id, kpiFilter: undefined };
    }

    const statsFilter = filter.statsFilter || { ...filter, kpiFilter: undefined, responder_id: undefined };
    const countPromise = getEmergencyPageExactCount(filter, user, abortSignal);
    const statsPromise = getEmergencyRequestsPageStats(statsFilter, user, true, abortSignal);

    let dataQuery = supabase.from(TABLE_NAME).select('*');
    dataQuery = applyEmergencyRequestScope(dataQuery, user);
    dataQuery = applyEmergencyListFilters(dataQuery, filter);
    dataQuery = applyEmergencyKpiFilter(dataQuery, filter.kpiFilter);

    const sortKey = EMERGENCY_REQUEST_SORT_FIELDS.has(filter.sortKey) ? filter.sortKey : 'updated_at';
    dataQuery = dataQuery.order(sortKey, { ascending: filter.sortDirection === 'asc', nullsFirst: false }).order('id', { ascending: true });

    const limit = Number(filter.limit);
    const offset = Number(filter.offset) || 0;
    if (Number.isFinite(limit) && limit > 0) {
      dataQuery = dataQuery.range(offset, offset + limit - 1);
    }
    dataQuery = applyQueryAbortSignal(dataQuery, abortSignal);

    const [{ data, error }, count, stats] = await Promise.all([
      dataQuery,
      countPromise,
      statsPromise,
    ]);
    throwIfQueryAborted(abortSignal);
    if (error) throw error;

    const paymentByRequestId = await getLatestPaymentMapForRequests(data || [], abortSignal);
    throwIfQueryAborted(abortSignal);
    const normalizedRows = (data || []).map((row) =>
      normalizeEmergencyRequestRow(row, paymentByRequestId.get(row.id))
    );

    return {
      data: normalizedRows,
      count: count || 0,
      stats,
    };
  } catch (error) {
    if (!filter?.quiet) {
      console.error('Error fetching emergency requests page:', error);
    }
    throw error;
  }
}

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
