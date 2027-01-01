/**
 * Verification Service
 * Handles provider verification with RBAC integration
 * Admin-only verification with proper authorization
 */

import { supabase } from '../lib/supabase';
import { getCurrentUser } from './authService';
import { logProviderActivity } from './activityService';
import { isAdmin, AuthorizationError, logAuthorizationEvent, handleServiceError } from './rbacPatterns';

import { verificationReadScope, canReadProviderApprovals, applyVerificationReadScope, verifiedCount } from './verificationReadScope';

const TABLE_NAME = 'profiles';
const PROVIDER_STATS_CACHE_MS = 30000;
const providerVerificationStatsCache = new Map();

function clearProviderVerificationStatsCache() {
  providerVerificationStatsCache.clear();
}

const providerRead = (query, scope, filters) => applyVerificationReadScope(
  query.eq('role', 'provider'), scope, {
    search: filters.search, searchColumns: ['username', 'email', 'full_name'],
    providerType: filters.providerType, createdAt: filters.created_at,
  },
);

async function getProviderCount(scope, filters, status = null) {
  try {
    let query = providerRead(supabase.from(TABLE_NAME).select('id', { count: 'exact', head: true }), scope, filters);
    if (status !== null) query = query.eq('bvn_verified', status);
    const { count, error } = await query;
    if (error) throw error;
    return verifiedCount(count);
  } catch (error) {
    console.warn('[verificationService] provider count unavailable:', error?.message || error);
    return null;
  }
}

async function getProviderVerificationStats(scope, filters = {}) {
  const key = JSON.stringify([scope.actorId, scope.role, scope.organizationId, filters.search || '', filters.providerType || '', filters.created_at || null]);
  const cached = providerVerificationStatsCache.get(key);
  if (cached && Date.now() - cached.timestamp < PROVIDER_STATS_CACHE_MS) return cached.promise;
  const promise = Promise.all([
    getProviderCount(scope, filters, false),
    getProviderCount(scope, filters, true),
    getProviderCount(scope, filters),
  ]).then(([pending, approved, total]) => {
    // Never retain unknown or contradictory estimates as zero or a green state.
    if ([pending, approved, total].some(value => value === null) || pending + approved > total) {
      providerVerificationStatsCache.delete(key);
      return { pending: null, approved: null, rejected: 0, total: null };
    }
    return { pending, approved, rejected: 0, total };
  });
  providerVerificationStatsCache.set(key, { timestamp: Date.now(), promise });
  // Bound the cache for arbitrary filter/actor combinations.
  if (providerVerificationStatsCache.size > 32) providerVerificationStatsCache.delete(providerVerificationStatsCache.keys().next().value);
  return promise;
}

/**
 * Get verification queue with filters and pagination
 * Admin only - enforces RBAC at service layer
 */
export async function getVerificationQueue(filters = {}) {
  try {
    // Check if user can access verification queue
    const user = await getCurrentUser();
    const role = user?.role || 'viewer';

    // Silent Guard: Return empty instead of throwing for unauthorized console access
    if (!['admin', 'org_admin'].includes(role)) {
      if (role === 'patient') {
        return {
          data: [],
          stats: { pending: 0, approved: 0, total: 0 },
          pagination: { page: 1, limit: 12, total: 0, totalPages: 0 }
        };
      }
      throw new AuthorizationError('Admin or Org Admin access required for approvals', 'verification', 'getQueue');
    }

    const scope = verificationReadScope(user,filters.organizationId);
    if (!canReadProviderApprovals(scope)) throw new AuthorizationError('Provider applications require platform review', 'verification', 'getQueue');
    const {
      status = 'pending', // pending, approved, all
      search = '',
      providerType = null, // data-sync scope: 'driver' shows only fleet drivers (Ambulances FAB)
      page = 1,
      limit = 12,
      orderBy = 'created_at',
      orderDirection = 'desc'
    } = filters;

    let query = providerRead(supabase.from(TABLE_NAME).select('*', { count: 'exact' }), scope, filters);
    if (status === 'pending') query = query.eq('bvn_verified', false);
    else if (status === 'approved') query = query.eq('bvn_verified', true);
    // A provider cannot be "rejected" (no such state).
    else if (status === 'rejected') query = query.eq('bvn_verified', true).eq('bvn_verified', false);
    else if (status !== 'all') throw new Error('Unknown approval status');

    // Apply ordering
    query = query.order(orderBy, { ascending: orderDirection === 'asc' });

    // Apply pagination
    const offset = (page - 1) * limit;
    query = query.range(offset, offset + limit - 1);

    const { data, error, count } = await query;
    if (error) throw error;

    if (verifiedCount(count) === null) throw new Error('Approval queue count unavailable');
    const enrichedData = (data || []).map(p => ({
      ...p,
      display_id: p.display_id || null
    }));

    const stats = await getProviderVerificationStats(scope, filters);

    logAuthorizationEvent('verification', 'getQueue', null, true);

    return {
      data: enrichedData,
      stats,
      pagination: {
        page,
        limit,
        total: count || 0,
        totalPages: Math.ceil((count || 0) / limit)
      }
    };

  } catch (error) {
    return handleServiceError(error, 'verification', 'getQueue');
  }
}

/**
 * Verify or reject a provider
 * Admin only - enforces RBAC at service layer
 */
export async function verifyProvider(providerId, approved) {
  try {
    // Admin check - only admins can verify providers
    const adminCheck = await isAdmin();
    if (!adminCheck) {
      throw new AuthorizationError('Admin access required for provider verification', 'verification', 'verifyProvider');
    }

    if (approved !== true) throw new Error('Provider approval only');

    // Get provider info for audit
    const { data: provider, error: fetchError } = await supabase
      .from(TABLE_NAME)
      .select('username, email, role')
      .eq('id', providerId)
      .maybeSingle();

    if (fetchError) throw fetchError;
    if (!provider) {
      throw new Error('Provider not found');
    }

    if (provider.role !== 'provider') {
      throw new Error('Only providers can be verified');
    }

    // Update verification status.
    // Admin verifies ANOTHER user's row; owner-only RLS on profiles makes a
    // direct .update()...single() match 0 rows and 406 ("Cannot coerce the
    // result to a single JSON object"). Route through the SECURITY DEFINER RPC
    // already used by profilesService.updateProfile. RPC returns
    // jsonb {success, id}; mirror that handling.
    const { data, error } = await supabase.rpc('update_profile_by_admin', {
      target_user_id: providerId,
      profile_data: { bvn_verified: approved }
    });

    if (error) throw error;

    clearProviderVerificationStatsCache();

    logAuthorizationEvent('verification', 'verifyProvider', providerId, true,
      `${approved ? 'Approved' : 'Rejected'} provider: ${provider.username}`);

    // Log activity
    try {
      if (approved) {
        await logProviderActivity.verified(
          providerId,
          `New provider verified - ${provider.username}`,
          {
            email: provider.email,
            username: provider.username
          }
        );
      }
    } catch (activityError) {
      console.warn('Failed to log activity:', activityError);
    }

    return data;

  } catch (error) {
    return handleServiceError(error, 'verification', 'verifyProvider');
  }
}

/** Provider KPI companion for Today. Same authority, same count truth. */
export async function getVerificationStats() {
  try {
    const scope = verificationReadScope(await getCurrentUser());
    // profiles SELECT is owner/platform-admin only; no BVN review receiver for
    // org admins. An empty read must not be presented as zero waiting.
    if (!canReadProviderApprovals(scope)) return { pending: null, approved: null, total: null, recentSignups: null };
    const stats = await getProviderVerificationStats(scope);
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    const recentSignups = await getProviderCount(scope, { created_at: { start: weekAgo.toISOString().slice(0,10) } }, false);
    return { ...stats, recentSignups };
  } catch (error) {
    return handleServiceError(error, 'verification', 'getStats');
  }
}

/**
 * Subscribe to verification queue updates
 * Admin only subscription
 */
export function subscribeToVerificationQueue(callback) {
  // This function should be called after admin check is done
  const channel = supabase
    .channel('verification_queue_changes')
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: TABLE_NAME,
        filter: 'role=eq.provider'
      },
      (payload) => {
        if (payload.new) {
          callback(payload.new);
        }
      }
    )
    .subscribe();

  logAuthorizationEvent('verification', 'subscribe', null, true, 'Subscribed to verification queue');

  return () => {
    supabase.removeChannel(channel);
    logAuthorizationEvent('verification', 'unsubscribe', null, true, 'Unsubscribed from verification queue');
  };
}

/**
 * Check if the current user can approve provider records.
 */
export async function canVerifyProviders() {
  try {
    const user = await getCurrentUser();
    const role = user?.role || 'viewer';

    return role === 'admin';
  } catch (error) {
    logAuthorizationEvent('verification', 'canVerify', null, false, error.message);
    return false;
  }
}
