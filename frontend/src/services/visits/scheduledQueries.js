import { supabase } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
import { applyQueryAbortSignal, throwIfQueryAborted } from '../queryAbort';
import { normalizeVisitForUI } from './normalization';

export const SCHEDULED_VISIT_PAGE_SIZE = 20;
export const CLINICIAN_IDENTITY_UNLINKED = 'No clinician identity is linked to this account.';
// ADOPT-30: the scheduled lane feeds the same VisitsDetailRail as generic
// history (lifecycle_state carries rating_pending/rated), so it adopts the
// same numeric/financial outcome columns. Patient-authored rating_comment and
// the bare tip_payment_id FK stay excluded (scheduledQueries.test.js pins it).
export const SCHEDULED_VISIT_SELECT = `
  id,
  display_id,
  user_id,
  doctor_id,
  hospital_id,
  request_id,
  care_mode,
  scheduled_start_at,
  scheduled_end_at,
  scheduled_timezone,
  status,
  lifecycle_state,
  lifecycle_updated_at,
  rating,
  rated_at,
  tip_amount,
  tip_currency,
  tipped_at,
  type,
  specialty,
  doctor_name,
  doctor_image,
  hospital_name,
  date,
  created_at,
  updated_at,
  patient:profiles!visits_user_id_fkey (
    id,
    username,
    email,
    full_name,
    phone,
    image_uri,
    avatar_url
  ),
  doctor_record:doctors!visits_doctor_id_fkey (
    id,
    profile_id,
    name,
    image,
    specialization,
    hospital_id
  ),
  hospital_record:hospitals!visits_hospital_id_fkey (
    id,
    name,
    address,
    timezone
  )
`;

const STATUS_TO_SOURCE = Object.freeze({
  scheduled: ['upcoming'],
  in_progress: ['in_progress'],
  completed: ['completed'],
  cancelled: ['cancelled'],
});

export const sanitizeScheduledVisitSearch = (value) => String(value || '')
  .trim()
  .replace(/[,%]/g, ' ')
  .replace(/\s+/g, ' ')
  .trim()
  .slice(0, 80);

const resolveScheduledVisitScope = async (authoritativeActor) => {
  const actor = authoritativeActor || await getCurrentUser();
  if (!actor || !['admin', 'org_admin', 'provider'].includes(actor.role)) {
    throw new Error('Scheduled visits are unavailable for this role.');
  }

  if (actor.role !== 'provider') return { actor, doctorId: null };
  const { data, error } = await supabase
    .from('doctors')
    .select('id')
    .eq('profile_id', actor.id)
    .maybeSingle();
  if (error) throw error;
  if (!data?.id) throw new Error(CLINICIAN_IDENTITY_UNLINKED);
  return { actor, doctorId: data.id };
};

const applySourceScope = (query, scope) => {
  let next = query
    .is('request_id', null)
    .in('care_mode', ['in_person', 'telemedicine_async'])
    .not('scheduled_start_at', 'is', null);

  if (scope.actor.role === 'org_admin') {
    const ids = Array.isArray(scope.actor.hospital_ids) ? scope.actor.hospital_ids : [];
    next = next.in('hospital_id', ids.length ? ids : ['00000000-0000-0000-0000-000000000000']);
  } else if (scope.actor.role === 'provider') {
    next = next.eq('doctor_id', scope.doctorId);
  }
  return next;
};

export const nextUtcDate = date => {
  const next = new Date(date+'T00:00:00.000Z');
  if (!Number.isFinite(next.getTime())) return null;
  next.setUTCDate(next.getUTCDate()+1);
  return next.toISOString();
};
const applyScheduledFilters = (query, filters = {}, kpiFilter = 'all') => {
  let next = query;
  const careModes = Array.isArray(filters.care_mode)
    ? filters.care_mode
    : Array.isArray(filters.visit_type)
      ? filters.visit_type.filter((value) => ['in_person', 'telemedicine_async'].includes(value))
      : [];
  if (careModes.length) next = next.in('care_mode', careModes);

  // ADOPT-65: 'today' is a calendar-day scope, never a lifecycle status; it
  // must not fall into the STATUS_TO_SOURCE mapping (that would query
  // status='today' and return a dishonest empty list).
  const statusFilters = kpiFilter && kpiFilter !== 'all' && kpiFilter !== 'today'
    ? [kpiFilter]
    : Array.isArray(filters.status)
      ? filters.status
      : filters.status ? [filters.status] : [];
  const sourceStatuses = [...new Set(statusFilters.flatMap((status) => STATUS_TO_SOURCE[status] || [status]))];
  if (sourceStatuses.length) next = next.in('status', sourceStatuses);

  if (filters.date?.start) next = next.gte('scheduled_start_at', `${filters.date.start}T00:00:00.000Z`);
  if (filters.date?.end && nextUtcDate(filters.date.end)) next = next.lt('scheduled_start_at', nextUtcDate(filters.date.end));

  if (kpiFilter === 'today') {
    // Same UTC day-bound convention as the filters.date branch above, applied
    // on top of any user date range rather than replacing it.
    const todayIso = new Date().toISOString().split('T')[0];
    next = next.gte('scheduled_start_at', `${todayIso}T00:00:00.000Z`);
    next = next.lt('scheduled_start_at', nextUtcDate(todayIso));
  }

  const search = sanitizeScheduledVisitSearch(filters.search);
  if (search) {
    const pattern = `%${search}%`;
    next = next.or([
      `display_id.ilike.${pattern}`,
      `type.ilike.${pattern}`,
      `hospital_name.ilike.${pattern}`,
      `doctor_name.ilike.${pattern}`,
      `specialty.ilike.${pattern}`,
    ].join(','));
  }
  return next;
};

const applyScheduledOrder = (query, sortConfig = {}) => {
  const allowed = new Set(['scheduled_start_at', 'updated_at', 'status', 'care_mode', 'hospital_name', 'doctor_name', 'type']);
  const key = allowed.has(sortConfig.key) ? sortConfig.key : 'scheduled_start_at';
  const ascending = sortConfig.direction !== 'desc';
  return query.order(key, { ascending, nullsFirst: false }).order('id', { ascending: true });
};

const countScheduledRows = async ({ scope, filters, status, kpi = 'all', abortSignal }) => {
  let query = supabase.from('visits').select('id', { count: 'exact', head: true });
  query = applySourceScope(query, scope);
  query = applyScheduledFilters(query, { ...filters, status: status === 'no_show' ? ['cancelled'] : status ? [status] : undefined }, kpi);
  if (status === 'no_show') query = query.eq('lifecycle_state','no_show');
  query = applyQueryAbortSignal(query, abortSignal);
  const { count, error } = await query;
  throwIfQueryAborted(abortSignal);
  if (error) throw error;
  return count || 0;
};

// Strict unfiltered exact count for navigation. Reuse the page's disjoint
// scheduled lane and its resolved clinician identity; missing is not zero.
export async function getScheduledVisitExactCount(actor, abortSignal, kpi = "all") {
  throwIfQueryAborted(abortSignal);
  if (!actor || (actor.role === 'org_admin' && (!actor.organization_id || !Array.isArray(actor.hospital_ids))) ||
      (actor.role === 'provider' && ['driver','paramedic','ambulance','ambulance_service'].includes(actor.provider_type))) {
    throw new Error('Scheduled visit count scope unavailable');
  }
  const scope = await resolveScheduledVisitScope(actor);
  throwIfQueryAborted(abortSignal);
  const query = applyScheduledFilters(applySourceScope(supabase.from('visits').select('id',{count:'exact',head:true}),scope), {}, kpi);
  const {count,error} = await applyQueryAbortSignal(query,abortSignal);
  throwIfQueryAborted(abortSignal);
  if (error) throw error;
  if (!Number.isSafeInteger(count) || count < 0) throw new Error('Scheduled visit count unavailable');
  return count;
}

// Today uses the exact same identity, source and UTC day as the scheduled lane.
// A missing identity or count is an unavailable schedule, never zero.
export const getScheduledVisitTodayCount = actor => getScheduledVisitExactCount(actor, undefined, "today");

export async function getScheduledVisitsPageData({
  filters = {},
  kpiFilter = 'all',
  range = { start: 0, end: SCHEDULED_VISIT_PAGE_SIZE - 1 },
  sortConfig = { key: 'scheduled_start_at', direction: 'asc' },
  abortSignal,
  compact = false,
} = {}) {
  throwIfQueryAborted(abortSignal);
  const scope = await resolveScheduledVisitScope();
  throwIfQueryAborted(abortSignal);
  const start = Math.max(Number(range.start) || 0, 0);
  const requestedEnd = Math.max(Number(range.end) || start, start);
  const end = Math.min(requestedEnd, start + SCHEDULED_VISIT_PAGE_SIZE - 1);

  // Compact directories request the loaded prefix, but each database read
  // retains the existing bounded window, predicates, and role scope.
  const makePageQuery = (from, to) => {
    let query = supabase.from('visits').select(SCHEDULED_VISIT_SELECT, { count: 'exact' });
    query = applySourceScope(query, scope);
    query = applyScheduledFilters(query, filters, kpiFilter);
    return applyQueryAbortSignal(applyScheduledOrder(query, sortConfig).range(from, to), abortSignal);
  };
  const pageQuery = makePageQuery(start, end);

  const statsFilters = { ...filters, status: undefined };
  // ADOPT-65: today is one extra exact-count HEAD read (read path only) so the
  // scheduled lane's Today chip carries the same server-exact truth as the
  // status chips instead of a fabricated client zero.
  const [page, total, scheduled, inProgress, completed, cancelled, today, noShow] = await Promise.all([
    pageQuery,
    countScheduledRows({ scope, filters: statsFilters, abortSignal }),
    countScheduledRows({ scope, filters: statsFilters, status: 'scheduled', abortSignal }),
    countScheduledRows({ scope, filters: statsFilters, status: 'in_progress', abortSignal }),
    countScheduledRows({ scope, filters: statsFilters, status: 'completed', abortSignal }),
    countScheduledRows({ scope, filters: statsFilters, status: 'cancelled', abortSignal }),
    countScheduledRows({ scope, filters: statsFilters, kpi: 'today', abortSignal }),
    countScheduledRows({ scope, filters: statsFilters, status: 'no_show', abortSignal }),
  ]);
  throwIfQueryAborted(abortSignal);
  if (page.error) throw page.error;

  const rows = [...(page.data || [])];
  if (compact) {
    if (!Number.isSafeInteger(page.count) || page.count < 0) throw new Error('Scheduled visit count unavailable');
    const last = Math.min(requestedEnd, page.count - 1);
    for (let from = end + 1; from <= last; from += SCHEDULED_VISIT_PAGE_SIZE) {
      const chunk = await makePageQuery(from, Math.min(last, from + SCHEDULED_VISIT_PAGE_SIZE - 1));
      throwIfQueryAborted(abortSignal);
      if (chunk.error) throw chunk.error;
      if (chunk.count !== page.count) throw new Error('Scheduled visits changed during refresh. Try again.');
      rows.push(...(chunk.data || []));
    }
    // Do not silently omit a changed record or expose mismatched totals.
    if (rows.length !== Math.max(0, last - start + 1) || new Set(rows.map(row => row.id)).size !== rows.length) {
      throw new Error('Scheduled visits changed during refresh. Try again.');
    }
  }

  return {
    visits: rows.map(normalizeVisitForUI),
    count: page.count || 0,
    stats: { total, scheduled, inProgress, completed, cancelled, today, noShow },
    countBasis: 'server_exact',
    pageSize: SCHEDULED_VISIT_PAGE_SIZE,
  };
}

export async function getScheduledVisitById(visitId, { abortSignal } = {}) {
  if (!visitId) return null;
  const scope = await resolveScheduledVisitScope();
  let query = supabase
    .from('visits')
    .select(SCHEDULED_VISIT_SELECT)
    .eq('id', visitId);
  query = applySourceScope(query, scope);
  query = applyQueryAbortSignal(query, abortSignal);
  const { data, error } = await query.maybeSingle();
  throwIfQueryAborted(abortSignal);
  if (error) throw error;
  return data ? normalizeVisitForUI(data) : null;
}

// Search locator uses the exact scheduled read scope and predicates, but a
// narrow projection without patient/doctor joins or clinical/financial data.
export async function searchScheduledVisitRows(search, limit) {
  const term = sanitizeScheduledVisitSearch(search);
  if (term.length < 2) return [];
  const scope = await resolveScheduledVisitScope();
  let query = supabase.from('visits').select('id,display_id,hospital_name,doctor_name,care_mode,scheduled_start_at,scheduled_timezone,status');
  query = applySourceScope(query, scope);
  query = applyScheduledFilters(query,{search:term},'all');
  const {data,error} = await applyScheduledOrder(query,{key:'scheduled_start_at',direction:'asc'}).limit(limit);
  if(error) throw error;
  return (data||[]).map(row=>({...row,sourceKind:'scheduled_visit'}));
}
