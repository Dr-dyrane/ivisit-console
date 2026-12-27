import { supabase } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
import {
  EMPTY_SUBSCRIPTION_STATS,
  SUBSCRIPTION_PROJECTION_ERROR_MESSAGE,
  TABLE_NAME,
  TERMINAL_SUBSCRIBER_STATUSES,
  UNAVAILABLE_SUBSCRIPTION_STATS,
} from './constants';
import {
  applySubscriberBaseFilters,
  applySubscriberKpiFilter,
  withoutSubscriberFilterDimensions,
} from './queryFilters';

export const exactSubscriberCount = async (filter, applyBucket = (query) => query) => {
  let query = supabase.from(TABLE_NAME).select('id', { count: 'exact', head: true });
  query = applySubscriberBaseFilters(query, filter);
  query = applyBucket(query);
  const { count, error } = await query;
  if (error) throw error;
  if (count === null || count === undefined || !Number.isFinite(Number(count))) {
    throw new Error('Subscriber count is unavailable.');
  }
  return Number(count);
};

export async function getSubscriptionsPage(filter = {}) {
  const requestedLimit = Math.max(Number(filter.limit) || 20, 1);
  const limit = Math.min(requestedLimit, 100);
  const offset = Math.max(Number(filter.offset) || 0, 0);
  const sortKey = ['created_at', 'subscription_date'].includes(filter.sortKey)
    ? filter.sortKey
    : 'created_at';
  const ascending = filter.sortDirection === 'asc';

  try {
    const user = await getCurrentUser();
    if (user?.role !== 'admin') {
      return {
        data: [],
        count: 0,
        denied: true,
        failed: false,
        reason: 'admin_only',
        stats: {
          ...EMPTY_SUBSCRIPTION_STATS,
          exactCounts: false,
          available: false,
          reason: 'admin_only',
        },
      };
    }

    const readWindow = (start, length) => {
      let rowsQuery = supabase.from(TABLE_NAME).select('*', { count: 'exact' });
      rowsQuery = applySubscriberBaseFilters(rowsQuery, filter);
      rowsQuery = applySubscriberKpiFilter(rowsQuery, filter.kpiFilter);
      return rowsQuery
        .order(sortKey, { ascending, nullsFirst: false })
        .order('id', { ascending: true })
        .range(start, start + length - 1);
    };
    const rowsQuery = readWindow(offset, limit);

    // KPI counts navigate independent status and type dimensions while retaining
    // the shared search, date, and welcome-email scope.
    const kpiAgnosticFilter = withoutSubscriberFilterDimensions(filter);
    const totalStatsFilter = withoutSubscriberFilterDimensions(filter, ['status', 'type']);
    const statusStatsFilter = withoutSubscriberFilterDimensions(filter, ['status']);
    const typeStatsFilter = withoutSubscriberFilterDimensions(filter, ['type']);

    const statsPromise = Promise.all([
      exactSubscriberCount(totalStatsFilter),
      exactSubscriberCount(statusStatsFilter, (query) => query.eq('status', 'active')),
      exactSubscriberCount(
        statusStatsFilter,
        (query) => query
          .not('status', 'eq', 'active')
          .not('status', 'in', `(${TERMINAL_SUBSCRIBER_STATUSES.join(',')})`)
      ),
      exactSubscriberCount(
        statusStatsFilter,
        (query) => query.in('status', TERMINAL_SUBSCRIBER_STATUSES)
      ),
      exactSubscriberCount(typeStatsFilter, (query) => query.eq('type', 'paid')),
      exactSubscriberCount(typeStatsFilter, (query) => query.eq('type', 'free')),
      exactSubscriberCount(kpiAgnosticFilter, (query) => query.eq('new_user', true)),
      exactSubscriberCount(kpiAgnosticFilter, (query) => query.eq('welcome_email_sent', true)),
    ]).then(([total, active, pending, unsubscribed, paid, free, newUsers, welcomeSent]) => ({
      total,
      active,
      pending,
      unsubscribed,
      paid,
      free,
      newUsers,
      welcomeSent,
      exactCounts: true,
      available: true,
      scope: 'admin_subscriber_projection',
    })).catch(() => UNAVAILABLE_SUBSCRIPTION_STATS);

    const [rowsResult, stats] = await Promise.all([rowsQuery, statsPromise]);
    if (rowsResult.error) throw rowsResult.error;
    if (
      rowsResult.count === null
      || rowsResult.count === undefined
      || !Number.isFinite(Number(rowsResult.count))
    ) {
      throw new Error('Subscriber page count is unavailable.');
    }

    const data = [...(rowsResult.data || [])];
    const count = Number(rowsResult.count);
    // Compact views refresh the whole loaded prefix. Respect the existing
    // bounded API window; continue at the actual offset if a server cap applies.
    if (filter.compact) {
      const target = Math.min(requestedLimit, Math.max(0, count - offset));
      const seen = new Set(data.map(row => row.id));
      while (data.length < target) {
        if (filter.abortSignal?.aborted) throw new Error('Subscriber read cancelled');
        const next = await readWindow(offset + data.length, Math.min(100, target - data.length));
        if (next.error || Number(next.count) !== count || !next.data?.length || next.data.some(row => seen.has(row.id))) {
          throw new Error('Subscriber list changed while loading. Try again.');
        }
        next.data.forEach(row => seen.add(row.id));
        data.push(...next.data);
      }
    }
    return {
      data,
      count,
      denied: false,
      failed: false,
      reason: null,
      stats,
    };
  } catch (error) {
    if (!filter.quiet) console.error('Subscriber page query error:', error);
    return {
      data: [],
      count: 0,
      denied: false,
      failed: true,
      reason: 'query_failed',
      errorMessage: SUBSCRIPTION_PROJECTION_ERROR_MESSAGE,
      stats: {
        ...EMPTY_SUBSCRIPTION_STATS,
        exactCounts: false,
        available: false,
        reason: 'query_failed',
      },
    };
  }
}
