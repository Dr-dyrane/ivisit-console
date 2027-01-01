import { supabase, demoPreviewEnabled } from '../lib/supabase';
import { searchScopedUserDirectory } from './profiles/usersPageRead';
import { applyAmbulancePageAuth } from './ambulances/scope';
import { applyAmbulancePageFilters, applyAmbulancePageSort } from './ambulances/filters';
import { isValidUUID } from '../lib/utils';
import { applyAuthFilter } from './authService';
import { searchEmergencyRequestRows } from './emergency/listQueries';
import { searchVisitRows } from './visits/searchQueries';
import { formatVisitInFacilityTimezone } from './visits/normalization';

const SEARCH_HISTORY_TABLE = 'search_history';
const SEARCH_EVENTS_TABLE = 'search_events';

export const normalizeSearchDestinationPath = (destination) => {
  if (typeof destination !== 'string' || !destination.trim()) return null;

  const path = destination.trim().split(/[?#]/, 1)[0];
  if (!path) return null;

  const absolutePath = path.startsWith('/') ? path : `/${path}`;
  return absolutePath.length > 1 && absolutePath.endsWith('/')
    ? absolutePath.slice(0, -1)
    : absolutePath;
};

const getAccessibleSearchPaths = (accessibleNav) => new Set([
  ...(accessibleNav?.main || []),
  ...(accessibleNav?.ops?.items || []),
  ...(accessibleNav?.mgmt?.items || []),
  ...(accessibleNav?.finance?.items || []),
  ...(accessibleNav?.user?.items || []),
].map(item => normalizeSearchDestinationPath(item.path)).filter(Boolean));

export const isSearchDestinationAccessible = (destination, accessibleNav) => (
  getAccessibleSearchPaths(accessibleNav).has(normalizeSearchDestinationPath(destination))
);

export const filterSearchResultsByNavigation = (searchResults, accessibleNav) => {
  const accessiblePaths = getAccessibleSearchPaths(accessibleNav);

  return (Array.isArray(searchResults) ? searchResults : [])
    .map(category => ({
      ...category,
      items: (Array.isArray(category?.items) ? category.items : [])
        .filter(item => accessiblePaths.has(normalizeSearchDestinationPath(item?.path))),
    }))
    .filter(category => category.items.length > 0);
};

const isMissingRelationError = (error, relationName) => {
  if (!error) return false;
  if (error.code === '42P01' || error.code === 'PGRST204') return true;
  const message = String(error.message || '').toLowerCase();
  return message.includes(String(relationName || '').toLowerCase()) && message.includes('does not exist');
};

export const searchService = {
  async searchAll(query, limit = 50, { profile } = {}) {
    if (!query || query.trim().length < 2) return { results: [], total: 0 };

    const searchTerm = query.toLowerCase();
    const results = [];

    try {
      const projections = await Promise.allSettled([
        this.searchDoctors(searchTerm, limit, profile),
        this.searchHospitals(searchTerm, limit, profile),
        this.searchAmbulances(searchTerm, limit, profile),
        this.searchVisits(searchTerm, limit),
        this.searchEmergencies(searchTerm, limit),
        this.searchUsers(searchTerm, limit, profile),
      ]);

      const categories = [
        { category: 'Staff', path: '/doctors', icon: 'Stethoscope', color: '#8B5CF6' },
        { category: 'Hospitals', path: '/hospitals', icon: 'Building2', color: '#3B82F6' },
        { category: 'Ambulances', path: '/ambulances', icon: 'Ambulance', color: '#EF4444' },
        { category: 'Visits', path: '/visits', icon: 'Calendar', color: '#10B981' },
        { category: 'Requests', path: '/emergencies', icon: 'AlertTriangle', color: '#F59E0B' },
        { category: 'Users', path: '/users', icon: 'Users', color: '#06B6D4' },
      ];
      const errors = [];

      projections.forEach((projection, index) => {
        const category = categories[index];
        if (projection.status === 'fulfilled') {
          if (projection.value.length) results.push({ ...category, items: projection.value });
          return;
        }
        errors.push({ category: category.category, path: category.path });
      });

      await this.trackSearch(query, results.reduce((sum, cat) => sum + cat.items.length, 0));

      return {
        results,
        errors,
        total: results.reduce((sum, cat) => sum + cat.items.length, 0),
      };
    } catch (error) {
      console.error('Search error:', error);
      throw error;
    }
  },

  async searchDoctors(query, limit, profile) {
    // Staff is a console management directory, not the patient-facing provider
    // directory. Require resolved hospital scope before any organization query.
    if (profile?.role !== 'admin' && profile?.role !== 'org_admin') return [];
    if (profile.role === 'org_admin' && (!isValidUUID(profile.organization_id)
      || !Array.isArray(profile.hospital_ids) || !profile.hospital_ids.length
      || profile.hospital_ids.some(id=>!isValidUUID(id)))) return [];
    const term = String(query || '').trim().replace(/[%_,()]/g,' ').replace(/\s+/g,' ');
    if (!term) return [];
    let projection = supabase.from('doctors')
      .select('id,name,specialization,status,is_available,hospital_id,created_at,updated_at,current_patients');
    projection = applyAuthFilter(projection, profile, {userIdField:'profile_id',orgIdField:'hospital_id'});
    const { data, error } = await projection
      .or(`name.ilike.%${term}%,specialization.ilike.%${term}%,department.ilike.%${term}%`)
      .limit(limit);
    if (error) throw error;
    return (data || []).map(doctor=>({
      id:doctor.id,
      title:doctor.name || 'Unknown staff',
      subtitle:doctor.specialization || '',
      doctor:{...doctor,status:doctor.status||'unknown'},
      type:'doctor',
      path:`/doctors?id=${doctor.id}`,
    }));
  },

  async searchHospitals(query, limit, profile) {
    // Patient-facing verified facilities are intentionally publicly readable.
    // Console management search must match the Hospitals directory's scope.
    if (profile?.role !== 'admin' && (profile?.role !== 'org_admin' || !profile.organization_id)) return [];
    let projection = supabase.from('hospitals')
      .select('id, name, type, address, rating, status, verified, available_beds, retired_at');
    if (profile.role === 'org_admin') projection = projection.eq('organization_id', profile.organization_id);
    const { data, error } = await projection
      .or(`name.ilike.%${query}%,type.ilike.%${query}%,address.ilike.%${query}%`)
      .limit(limit);

    if (error) throw error;

    return (data || []).map(h => ({
      id: h.id,
      title: h.name || 'Unknown Hospital',
      subtitle: [h.type,h.address].filter(Boolean).join(' • ') || null,
      rating: h.rating,
      hospital: {id:h.id,name:h.name,address:h.address,status:h.status || 'unknown',verified:h.verified === true,available_beds:h.available_beds ?? null,retired_at:h.retired_at ?? null},
      type: 'hospital',
      path: `/hospitals?id=${h.id}`
    }));
  },

  async searchAmbulances(query, limit, profile) {
    if (profile?.role !== 'admin' && (profile?.role !== 'org_admin' || !isValidUUID(profile.organization_id))) return [];
    // Same scope and search semantics as the fleet directory, with a minimal
    // projection: Search does not fetch drivers, contact details or call history.
    let projection = supabase.from('ambulances')
      .select('id, call_sign, type, status, hospital_id, created_at, updated_at');
    projection = applyAmbulancePageAuth(projection, profile);
    projection = applyAmbulancePageFilters(projection, { search: query });
    const { data, error } = await applyAmbulancePageSort(projection).limit(limit);
    if (error) throw error;
    const rows = data || [];
    const stationIds = [...new Set(rows.map(row=>row.hospital_id).filter(isValidUUID))];
    let names = new Map();
    if (stationIds.length) {
      const {data:stations,error:stationError}=await supabase.from('hospitals').select('id,name').in('id',stationIds);
      if (!stationError) names = new Map((stations||[]).map(station=>[station.id,station.name]));
    }
    return rows.map(a => ({
      id: a.id,
      title: a.call_sign || 'Unknown Ambulance',
      subtitle: names.get(a.hospital_id) || 'Fleet unit',
      ambulance: {...a, station_name:names.get(a.hospital_id)||null},
      type: 'ambulance',
      path: `/ambulances?id=${a.id}`
    }));
  },

  async searchVisits(query, limit) {
    const rows = await searchVisitRows(query, limit);
    return rows.map(v => ({
      id: v.id,
      title: v.display_id || v.hospital_name || 'Visit record',
      subtitle: [v.display_id ? v.hospital_name : null, v.doctor_name, v.sourceKind === 'scheduled_visit'
        ? formatVisitInFacilityTimezone(v)
        : v.date ? new Date(v.date).toLocaleDateString() : null].filter(Boolean).join(' • '),
      // A locator, never the clinical detail payload. Distinguish sources without
      // assigning a fabricated lifecycle status or exposing a patient identity.
      sourceKind: v.sourceKind,
      type: 'visit',
      path: `/visits?id=${encodeURIComponent(v.id)}${v.sourceKind === 'scheduled_visit' ? '&source=scheduled' : ''}`
    }));
  },

  async searchEmergencies(query, limit) {
    const data = await searchEmergencyRequestRows(query, limit);

    return (data || []).map(e => ({
      id: e.id,
      title: e.service_type || 'Unknown request',
      subtitle: `${e.hospital_name || 'Unknown Hospital'} • ${e.status || 'Unknown Status'}`,
      request: e,
      type: 'emergency',
      path: `/emergencies?id=${e.id}`
    }));
  },

  async searchUsers(query, limit, profile) {
    if (!['admin','org_admin'].includes(profile?.role)) return [];
    if (profile.role==='org_admin' && (!isValidUUID(profile.organization_id) || (demoPreviewEnabled !== true && !profile.id))) return [];
    const search = String(query||'').replace(/[%_,()]/g,' ').trim();
    if(search.length<2)return [];
    let data;
    if (profile.role==='org_admin' && demoPreviewEnabled !== true) {
      data=await searchScopedUserDirectory(profile,search,limit);
    } else {
      let request=supabase.from('profiles')
        .select('id, username, full_name, avatar_url, image_uri, role, provider_type, bvn_verified, created_at, organization_id');
      request=applyAuthFilter(request,profile,{userIdField:'id',orgIdField:'organization_id'});
      const outcome=await request.or(`username.ilike.%${search}%,email.ilike.%${search}%,full_name.ilike.%${search}%`).limit(limit);
      if(outcome.error)throw outcome.error;
      data=outcome.data;
    }
    return (data||[]).filter(u=>profile.role==='admin'||u.organization_id===profile.organization_id).map(u=>({
      id:u.id,title:u.full_name||u.username||'Unnamed user',subtitle:u.role?String(u.provider_type||u.role).replace(/_/g,' '):null,
      avatar:u.avatar_url||u.image_uri,type:'user',user:u,path:`/users?id=${u.id}`,
    }));
  },

  async trackSearch(query, resultCount) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase.from(SEARCH_HISTORY_TABLE).insert([
        {
          user_id: user.id,
          query: query.toLowerCase(),
          result_count: resultCount,
          created_at: new Date().toISOString()
        }
      ]);
      if (error && isMissingRelationError(error, SEARCH_HISTORY_TABLE)) {
        await supabase.from(SEARCH_EVENTS_TABLE).insert([
          {
            query: query.toLowerCase(),
            source: 'history_fallback',
            metadata: {
              result_count: resultCount,
            },
            created_at: new Date().toISOString(),
          },
        ]);
        return;
      }
      if (error) throw error;
    } catch (error) {
      console.error('Error tracking search:', error);
    }
  },

  async getRecentSearches(limit = 8) {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return [];

    const { data, error } = await supabase
      .from(SEARCH_HISTORY_TABLE)
      .select('query, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) throw error;
    return (data || []).map(item => ({
      query: item.query,
      timestamp: new Date(item.created_at),
      icon: 'Clock'
    }));
  },

  async clearRecentSearches() {
    const { data, error: authError } = await supabase.auth.getUser();
    if (authError) throw authError;
    if (!data?.user?.id) throw new Error('Sign in to clear recent searches.');

    const { error } = await supabase
      .from(SEARCH_HISTORY_TABLE)
      .delete()
      .eq('user_id', data.user.id);

    if (error) throw error;
  },

  async getTrendingSearches(limit = 8, days = 7) {
    const { data, error } = await supabase
      .rpc('get_trending_searches', {
        days_back: days,
        limit_count: limit
      });

    if (error) throw error;
    return (data || []).map((item, idx) => ({
      query: item.query,
      count: item.count,
      rank: idx + 1,
      icon: 'TrendingUp',
      color: ['#EF4444', '#F97316', '#F59E0B', '#FBBF24'][idx % 4]
    }));
  },

  async recordSelection(query, resultType, resultId) {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { error } = await supabase.from('search_selections').insert([
        {
          user_id: user.id,
          query: query.toLowerCase(),
          result_type: resultType,
          result_id: resultId,
          created_at: new Date().toISOString()
        }
      ]);

      if (error && isMissingRelationError(error, 'search_selections')) {
        await supabase.from(SEARCH_EVENTS_TABLE).insert([
          {
            query: query.toLowerCase(),
            source: 'selection_fallback',
            selected_key: resultId,
            metadata: {
              result_type: resultType,
            },
            created_at: new Date().toISOString(),
          },
        ]);
        return;
      }
      if (error) throw error;
    } catch (error) {
      console.error('Error recording selection:', error);
    }
  }
};
