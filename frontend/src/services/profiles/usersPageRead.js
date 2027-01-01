import { supabase, demoPreviewEnabled } from '../../lib/supabase';
import { applyAuthFilter, getCurrentUser } from '../authService';
import { withRetry } from '../supabaseHelpers';
import { PROFILE_TABLE_NAME } from './constants';
import { isValidUUID } from '../../lib/utils';

const USER_SORT_FIELDS = new Set(['created_at', 'updated_at', 'username', 'email', 'role']);

function applyUserListFilters(query, filter = {}) {
  if (filter.organization_id) {
    if (!isValidUUID(filter.organization_id)) throw new Error('Organization scope unavailable.');
    query = query.eq('organization_id', filter.organization_id);
  }
  if (filter.forceEmpty) {
    query = query.eq('id', '00000000-0000-0000-0000-000000000000');
  }
  if (filter.role) {
    const roles = Array.isArray(filter.role) ? filter.role : [filter.role];
    if (roles.length > 0) query = query.in('role', roles);
  }
  if (filter.provider_type) {
    const types = Array.isArray(filter.provider_type) ? filter.provider_type : [filter.provider_type];
    if (types.length > 0) query = query.in('provider_type', types);
  }
  if (filter.verified !== undefined) {
    query = query.eq('bvn_verified', filter.verified);
  }
  if (filter.onboarding_status && filter.onboarding_status !== 'all') {
    query = query.eq('onboarding_status', filter.onboarding_status);
  }
  if (filter.search) {
    const search = String(filter.search).replace(/[%_,]/g, ' ').trim();
    if (search) {
      query = query.or(
        `username.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%,full_name.ilike.%${search}%`
      );
    }
  }
  const range = filter.created_at || {};
  if (range.start) {
    query = query.gte('created_at', new Date(`${range.start}T00:00:00.000Z`).toISOString());
  }
  if (range.end) {
    query = query.lte('created_at', new Date(`${range.end}T23:59:59.999Z`).toISOString());
  }
  return query;
}

// RLS deliberately protects profiles to self/platform-admin. Never widen that
// policy or fall back to an unpaginated Auth metadata read for org operators.
// The shared backend receiver independently derives the authenticated actor and
// returns only the scoped staff projection, exact counts and allowed details.
const requiresScopedDirectory = (actor) => actor?.role === 'org_admin' && demoPreviewEnabled !== true;
const asArray = value => Array.isArray(value) ? (value.length ? value : null) : value ? [value] : null;
const dateBound = (day, end=false) => day ? new Date(`${day}T${end ? '23:59:59.999' : '00:00:00.000'}Z`).toISOString() : null;
const finiteCount = value => Number.isSafeInteger(value) && value >= 0;
async function readScopedDirectory(actor, filter = {}, recordId = null) {
  if (!actor?.id || !isValidUUID(actor.organization_id) ||
      (filter.organization_id && filter.organization_id !== actor.organization_id)) {
    throw new Error('Organization scope unavailable.');
  }
  if (recordId && !isValidUUID(recordId)) throw new Error('User record unavailable.');
  const limit = filter.limit ?? 25, offset = filter.offset ?? 0;
  if (!Number.isSafeInteger(limit) || limit < 1 || limit > 120 ||
      !Number.isSafeInteger(offset) || offset < 0) throw new Error('User directory page is invalid.');
  const {data,error} = await supabase.rpc('console_users_directory', {
    p_organization_id:actor.organization_id, p_record_id:recordId,
    p_roles:asArray(filter.role), p_provider_types:asArray(filter.provider_type),
    p_verified:filter.verified ?? null,
    p_onboarding_status: filter.onboarding_status && filter.onboarding_status !== 'all' ? filter.onboarding_status : null,
    p_search:filter.search ? String(filter.search).replace(/[%_,]/g,' ').trim() || null : null,
    p_created_from:dateBound(filter.created_at?.start), p_created_through:dateBound(filter.created_at?.end,true),
    p_sort_key:USER_SORT_FIELDS.has(filter.sortKey) ? filter.sortKey : 'created_at',
    p_sort_direction:filter.sortDirection==='asc'?'asc':'desc', p_limit:recordId?1:limit,
    p_offset:recordId?0:offset, p_force_empty:Boolean(filter.forceEmpty),
  });
  if (error) throw error;
  const validRows = Array.isArray(data?.data) && data.data.every(row =>
    row?.id && isValidUUID(row.id) && row.organization_id===actor.organization_id &&
    ['org_admin','provider','dispatcher','viewer'].includes(row.role) &&
    !row.staff_departed_at && (!recordId || row.id===recordId));
  const validStats = ['total','provider','org_admin','patient','verified'].every(key=>finiteCount(data?.stats?.[key]));
  if (!validRows || !finiteCount(data?.count) || data.count<data.data.length ||
      data.data.length>(recordId?1:limit) || (recordId&&data.count>1) || !validStats || data.statsError) {
    throw new Error('Scoped user directory response unavailable.');
  }
  return {...data, data:data.data.map(row=>({...row,directory_private_fields_omitted:true})), statsError:null};
}

export async function searchScopedUserDirectory(actor, search, limit) {
  const page=await readScopedDirectory(actor,{search,limit,offset:0});
  // Global search renders only identity/navigation fields, not contact or private metadata.
  return page.data.map(({id,username,full_name,avatar_url,image_uri,role,provider_type,bvn_verified,created_at,organization_id})=>
    ({id,username,full_name,avatar_url,image_uri,role,provider_type,bvn_verified,created_at,organization_id}));
}

// ADOPT-29: surface auth.users.last_sign_in_at on the page rows via the
// EXISTING admin-gated get_all_auth_users read (the RPC raises for any role
// outside admin/org_admin/dispatcher, so the attempt mirrors the same gate
// getProfiles uses for includeAuthData). Enrichment is read-only and
// fail-open to absence: any error, refusal, or non-array payload leaves the
// rows without the field so the UI renders an honest absence, never a
// fabricated sign-in time. Org actors keep their own organization scope.
const AUTH_ENRICHED_ROLES = new Set(['admin', 'org_admin', 'dispatcher']);

async function attachLastSignIn(rows, user, requestedOrg = null) {
  if (!Array.isArray(rows) || rows.length === 0) return rows;
  if (!AUTH_ENRICHED_ROLES.has(user?.role)) return rows;
  try {
    const organizationId = user.role === 'admin' ? requestedOrg : user.organization_id || null;
    const { data, error } = await supabase.rpc('get_all_auth_users', {
      p_organization_id: organizationId,
    });
    if (error || !Array.isArray(data)) return rows;
    const signIns = new Map(data.map((entry) => [entry.id, entry.last_sign_in_at || null]));
    return rows.map((row) => (
      signIns.has(row.id) ? { ...row, last_sign_in_at: signIns.get(row.id) } : row
    ));
  } catch {
    return rows;
  }
}

// ADOPT-46: resolve the assigned fleet unit's human vehicle label through ONE
// read-only batched ambulances lookup for the landed page window (support
// donor pattern, 58a62e7d). profiles.assigned_ambulance_id is TEXT, so only
// UUID-shaped values reach the query. Resolution is non-fatal: RLS refusal,
// errors, or unmatched ids leave assigned_ambulance_label absent and the rail
// chip degrades to presence-only wording -- never a fabricated unit name and
// never a surfaced raw UUID. No write path changes here.
const UUID_SHAPE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const toAmbulanceVehicleLabel = (unit = {}) => (
  [unit.call_sign, unit.vehicle_number, unit.license_plate]
    .map((part) => String(part || '').trim())
    .find(Boolean) || null
);

async function attachAssignedAmbulanceLabels(rows, quiet) {
  if (!Array.isArray(rows) || rows.length === 0) return rows;
  const ids = [...new Set(
    rows
      .map((row) => (typeof row.assigned_ambulance_id === 'string' ? row.assigned_ambulance_id.trim() : ''))
      .filter((id) => UUID_SHAPE.test(id))
  )];
  if (ids.length === 0) return rows;
  try {
    const { data, error } = await supabase
      .from('ambulances')
      .select('id, call_sign, vehicle_number, license_plate')
      .in('id', ids);
    if (error || !Array.isArray(data)) return rows;
    const labels = new Map();
    data.forEach((unit) => {
      if (unit?.id) labels.set(unit.id, toAmbulanceVehicleLabel(unit));
    });
    return rows.map((row) => {
      const key = typeof row.assigned_ambulance_id === 'string' ? row.assigned_ambulance_id.trim() : '';
      return labels.has(key)
        ? { ...row, assigned_ambulance_label: labels.get(key) }
        : row;
    });
  } catch (error) {
    if (!quiet) console.error('Error resolving assigned ambulance labels:', error);
    return rows;
  }
}

export async function getUserExactCount(baseFilter, user, extra) {
  if (requiresScopedDirectory(user)) {
    const filter={...baseFilter,...(extra?.role?{role:extra.role}:{}),...(extra?.verified!==undefined?{verified:extra.verified}:{}),limit:1,offset:0};
    return (await readScopedDirectory(user,filter)).count;
  }
  let query = supabase.from(PROFILE_TABLE_NAME).select('id', { count: 'exact', head: true });
  query = applyAuthFilter(query, user, { userIdField: 'id', orgIdField: 'organization_id' });
  query = applyUserListFilters(query, baseFilter);
  if (extra?.role) query = query.eq('role', extra.role);
  if (extra?.verified !== undefined) query = query.eq('bvn_verified', extra.verified);
  const { count, error } = await query;
  if (error) throw error;
  if (!Number.isFinite(count)) throw new Error('Exact user count is unavailable');
  return count;
}

async function getUserPageStats(filter, user, quiet) {
  const statsFilter = {
    search: filter.search,
    created_at: filter.created_at,
    provider_type: filter.provider_type,
    organization_id: filter.organization_id,
  };
  try {
    const [total, provider, org_admin, patient, verified] = await Promise.all([
      getUserExactCount(statsFilter, user, {}),
      getUserExactCount(statsFilter, user, { role: 'provider' }),
      getUserExactCount(statsFilter, user, { role: 'org_admin' }),
      getUserExactCount(statsFilter, user, { role: 'patient' }),
      getUserExactCount(statsFilter, user, { verified: true }),
    ]);
    return {
      stats: { total, provider, org_admin, patient, verified },
      error: null,
    };
  } catch (error) {
    if (!quiet) console.error('Error fetching user page statistics:', error);
    return {
      stats: null,
      error: {
        kind: 'count_unavailable',
        message: 'User totals are unavailable. Retry to refresh them.',
      },
    };
  }
}

export async function getUsersPage(filter = {}) {
  try {
    const user = await getCurrentUser();

    if (requiresScopedDirectory(user)) {
      const page = await readScopedDirectory(user, filter);
      return {...page,data:await attachAssignedAmbulanceLabels(page.data,filter.quiet)};
    }
    const { data, count } = await withRetry(async () => {
      let query = supabase.from(PROFILE_TABLE_NAME).select('*', { count: 'exact' });
      query = applyAuthFilter(query, user, { userIdField: 'id', orgIdField: 'organization_id' });
      query = applyUserListFilters(query, filter);
      const sortKey = USER_SORT_FIELDS.has(filter.sortKey) ? filter.sortKey : 'created_at';
      query = query.order(sortKey, { ascending: filter.sortDirection === 'asc' });
      if (filter.limit) {
        const start = filter.offset || 0;
        query = query.range(start, start + filter.limit - 1);
      }
      const result = await query;
      if (result.error) throw result.error;
      return result;
    });
    if (!Number.isFinite(count)) throw new Error('Exact users page count is unavailable');

    let enriched = data || [];
    if (enriched.length > 0) {
      const { getDisplayIds } = await import('../displayIdService');
      const ids = enriched.map((profile) => profile.id);
      const displayIds = await getDisplayIds(ids, { quiet: filter.quiet });
      enriched = enriched.map((profile) => ({
        ...profile,
        display_id:
          profile.display_id ||
          (displayIds.get ? displayIds.get(profile.id) : displayIds[profile.id]) ||
          null,
      }));
    }

    enriched = await attachLastSignIn(enriched, user, filter.organization_id || null);
    enriched = await attachAssignedAmbulanceLabels(enriched, filter.quiet);

    const statsProjection = await getUserPageStats(filter, user, filter.quiet);
    return {
      data: enriched,
      count,
      stats: statsProjection.stats,
      statsError: statsProjection.error,
    };
  } catch (error) {
    if (!filter.quiet) console.error('Error fetching users page:', error);
    throw error;
  }
}

// Exact record handoff from Search: scope before querying, and never query on unresolved authority.
export async function getUserDirectoryRecord(recordId, {organization_id:requestedOrganizationId} = {}) {
  if (!isValidUUID(recordId)) return null;
  const actor = await getCurrentUser();
  if (!actor?.id || !['admin','org_admin'].includes(actor.role) || (actor.role==='org_admin' && !isValidUUID(actor.organization_id))) return null;
  if (requestedOrganizationId && (!isValidUUID(requestedOrganizationId) || (actor.role==='org_admin'&&requestedOrganizationId!==actor.organization_id))) return null;
  if (requiresScopedDirectory(actor)) {
    const page=await readScopedDirectory(actor,{organization_id:requestedOrganizationId},recordId);
    return page.data[0] || null;
  }
  let query = supabase.from(PROFILE_TABLE_NAME).select('*').eq('id',recordId);
  query = applyAuthFilter(query,actor,{userIdField:'id',orgIdField:'organization_id'});
  if(requestedOrganizationId)query=query.eq('organization_id',requestedOrganizationId);
  const {data,error} = await query.maybeSingle();
  if(error) throw error;
  if(!data || data.id!==recordId || (actor.role==='org_admin' && data.organization_id!==actor.organization_id) || (requestedOrganizationId&&data.organization_id!==requestedOrganizationId)) return null;
  const [record] = await attachLastSignIn([data],actor,requestedOrganizationId || null);
  return record;
}
