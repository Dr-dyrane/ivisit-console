import {activeFleetOnly} from './fleetRetirementService';
import { supabase } from '../lib/supabase';
import { getCurrentUser, applyAuthFilter } from './authService';
import { isValidUUID } from '../lib/utils';
import { applyAmbulanceOrgAdminScope } from './ambulances/scope';
import { enrichRequestPatientAvatars } from './emergency/patientAvatarEnrichment';

const MAP_REQUEST_LIMIT = 100;
const MAP_ENTITY_LIMIT = 1000;
const MAP_REQUEST_TYPES = ['ambulance', 'bed'];
const MAP_ACTIVE_ROUTE_STATUSES = ['in_progress', 'accepted', 'arrived'];
const ORGANIZATION_OPERATOR_ROLES = new Set(['org_admin', 'dispatcher']);
const EMERGENCY_AUTH_SCOPE = {
  userIdField: 'user_id',
  orgIdField: 'hospital_id',
  providerIdField: 'responder_id',
  resourceType: 'emergency',
};
const AMBULANCE_AUTH_SCOPE = {
  userIdField: 'profile_id',
  orgIdField: 'hospital_id',
  resourceType: 'ambulance',
};

const getSourceState = (error, rows, count, limit) => ({
  ready: !error,
  partial: !error && (Number.isFinite(count) ? count > rows.length : rows.length >= limit),
  limit,
  total: Number.isFinite(count) ? count : null,
});

const applyEmergencyRequestScope = (query, user) => {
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
};

const applyAmbulanceScope = (query, user) => {
  const organizationId = user?.organization_id;
  const hasResolvedHospitalScope = Array.isArray(user?.hospital_ids);

  if (
    ORGANIZATION_OPERATOR_ROLES.has(user?.role)
    && isValidUUID(organizationId)
    && hasResolvedHospitalScope
  ) {
    return applyAmbulanceOrgAdminScope(query, user);
  }

  return applyAuthFilter(query, user, AMBULANCE_AUTH_SCOPE);
};

/**
 * Supabase Map Service
 * Aggregates data streams for the Console Map View with RBAC
 */

export const supabaseMapService = {
  // --- Data Fetching ---

  /**
   * Fetch all initial data required for the map
   * Applies RBAC filters based on user role and organization
   */
  async fetchInitialMapData(options = {}) {
    const quiet = Boolean(options?.quiet);

    try {
      const user = await getCurrentUser();

      // 1. Emergencies with RBAC
      let emergenciesQuery = supabase
        .from('emergency_requests')
        .select('*', { count: 'exact' })
        .order('updated_at', { ascending: false, nullsFirst: false })
        .order('created_at', { ascending: false })
        .order('id', { ascending: true })
        .limit(MAP_REQUEST_LIMIT);

      emergenciesQuery = applyEmergencyRequestScope(emergenciesQuery, user);
      const emergencyFacetQueries = MAP_REQUEST_TYPES.map((serviceType) => (
        applyEmergencyRequestScope(
          supabase
            .from('emergency_requests')
            .select('id', { count: 'exact', head: true }),
          user
        ).eq('service_type', serviceType)
      ));
      const activeRoutesQuery = applyEmergencyRequestScope(
        supabase
          .from('emergency_requests')
          .select('id', { count: 'exact', head: true }),
        user
      )
        .eq('service_type', 'ambulance')
        .in('status', MAP_ACTIVE_ROUTE_STATUSES);

      // 2. Ambulances with RBAC
      let ambulancesQuery = supabase
        .from('ambulances')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .limit(MAP_ENTITY_LIMIT);

      // Apply RBAC for ambulances
      ambulancesQuery = activeFleetOnly(applyAmbulanceScope(ambulancesQuery, user));

      // 3. Hospitals with RBAC
      let hospitalsQuery = supabase
        .from('hospitals')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .limit(MAP_ENTITY_LIMIT);

      // Apply RBAC for hospitals (org admins see their org's hospitals, admins see all)
      if (user?.role !== 'admin' && user?.hospital_ids?.length) {
        // Org admin: scope to all hospitals under their organization
        hospitalsQuery = hospitalsQuery.in('id', user.hospital_ids);
      } else if (user?.role !== 'admin' && user?.organization_id) {
        // Fallback: match by organization_id
        hospitalsQuery = hospitalsQuery.eq('organization_id', user.organization_id);
      } else if (user?.role !== 'admin') {
        // Non-admin without org see no hospitals
        hospitalsQuery = hospitalsQuery.eq('id', '00000000-0000-0000-0000-000000000000');
      }

      const [emergencyResult, ambulanceResult, hospitalResult, activeRoutesResult, ...emergencyFacetResults] = await Promise.all([
        emergenciesQuery,
        ambulancesQuery,
        hospitalsQuery,
        activeRoutesQuery,
        ...emergencyFacetQueries,
      ]);
      const { data: emergencies, error: errEmergencies, count: emergencyCount } = emergencyResult;
      const { data: ambulances, error: errAmbulances, count: ambulanceCount } = ambulanceResult;
      const { data: hospitals, error: errHospitals, count: hospitalCount } = hospitalResult;

      if (errEmergencies && !quiet) console.error("Error fetching map emergencies:", errEmergencies);
      if (errAmbulances && !quiet) console.error("Error fetching map ambulances:", errAmbulances);
      if (errHospitals && !quiet) console.error("Error fetching map hospitals:", errHospitals);
      if (activeRoutesResult.error && !quiet) console.error("Error counting active map routes:", activeRoutesResult.error);

      const emergencyFacets = Object.fromEntries(MAP_REQUEST_TYPES.map((serviceType, index) => {
        const result = emergencyFacetResults[index] || {};
        if (result.error && !quiet) console.error(`Error counting ${serviceType} map requests:`, result.error);
        return [serviceType, {
          ready: !result.error,
          total: !result.error && Number.isFinite(result.count) ? result.count : null,
        }];
      }));

      const sourceState = {
        emergencies: {
          ...getSourceState(errEmergencies, emergencies || [], emergencyCount, MAP_REQUEST_LIMIT),
          facets: emergencyFacets,
          activeRoutes: {
            ready: !activeRoutesResult.error,
            exact: !activeRoutesResult.error && Number.isFinite(activeRoutesResult.count),
            total: !activeRoutesResult.error && Number.isFinite(activeRoutesResult.count)
              ? activeRoutesResult.count
              : null,
          },
        },
        ambulances: getSourceState(errAmbulances, ambulances || [], ambulanceCount, MAP_ENTITY_LIMIT),
        hospitals: getSourceState(errHospitals, hospitals || [], hospitalCount, MAP_ENTITY_LIMIT),
      };

      return {
        emergencies: errEmergencies ? [] : await enrichRequestPatientAvatars(emergencies || []),
        ambulances: ambulances || [],
        hospitals: hospitals || [],
        sourceState,
      };
    } catch (error) {
      if (!quiet) console.error("Error fetching initial map data:", error);
      throw error;
    }
  },

  // --- Subscriptions ---

  /**
   * Subscribe to all changes in emergency_requests
   * @param {function} onChange - Callback receiving (eventType, newRecord, oldRecord)
   */
  subscribeToEmergencies(onChange) {
    const channel = supabase
      .channel('map_emergencies_all')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'emergency_requests'
        },
        (payload) => {
          onChange(payload.eventType, payload.new, payload.old);
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  },

  /**
   * Subscribe to all changes in ambulances
   * @param {function} onChange - Callback receiving (eventType, newRecord, oldRecord)
   */
  subscribeToAmbulances(onChange) {
    const channel = supabase
      .channel('map_ambulances_all')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'ambulances'
        },
        (payload) => {
          onChange(payload.eventType, payload.new, payload.old);
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  },

  /**
   * Subscribe to hospital changes so the map can refresh its scoped facility
   * projection when availability or location changes.
   */
  subscribeToHospitals(onChange) {
    const channel = supabase
      .channel('map_hospitals_all')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'hospitals'
        },
        (payload) => {
          onChange(payload.eventType, payload.new, payload.old);
        }
      )
      .subscribe();

    return () => supabase.removeChannel(channel);
  }
};
