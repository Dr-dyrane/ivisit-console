import { hashKey, useQuery, useQueryClient } from '@tanstack/react-query';
import { getHospitalsPageData } from '../services/hospitalsService';

/**
 * useHospitalsQuery - real-data hospitals list via React Query (TanStack Query v5).
 *
 * Wraps hospitalsService.getHospitalsPageData, the route-owned Hospitals page
 * projection (list + exact count + page stats + display IDs, all behind RLS). This
 * mirrors useDoctorsQuery (the S3 reference migration, CONSOLE_LAYER_MODEL_PLAN
 * S3-1/2/3): it replaces the page's manual useState/useEffect/isMountedRef fetch
 * loop with caching, request de-duplication, and consistent loading/error state.
 *
 * The single hospitals store is the ['hospitals', filter] cache: the page reads it
 * here, mutations patch/settle it (useHospitalsMutations), and realtime invalidates
 * it. No second per-screen copy.
 *
 * @param {object} filter - passthrough options for getHospitalsPageData
 *   ({ filters, statsFilters, limit, offset, quiet }).
 * @returns {{ hospitals: any[], count: number, stats: object, recent: any[],
 *   loading: boolean, isFetching: boolean, error: unknown, refetch: function }}
 */
// Only a monotonically growing compact prefix may display the prior response.
// The actor, role, org, KPI, search, sort and all other filter fields must match.
export function canReuseHospitalPrefix(previous, next) {
  if (!previous?.compact || !next?.compact || previous.offset !== 0 || next.offset !== 0) return false;
  const { limit: previousLimit, ...previousScope } = previous;
  const { limit: nextLimit, ...nextScope } = next;
  return nextLimit > previousLimit && hashKey([previousScope]) === hashKey([nextScope]);
}

// A complete refreshed prefix can seed the smaller cache key after a count
// clamp. Never seed a desktop page window or an incomplete response.
export function seedClampedHospitalPrefix(queryClient, filter, nextLimit) {
  if (!filter.compact || filter.offset !== 0 || !Number.isSafeInteger(nextLimit) || nextLimit >= filter.limit) return false;
  const current = queryClient.getQueryData(['hospitals', filter]);
  if (!current || current.count > nextLimit || current.data?.length !== current.count) return false;
  queryClient.setQueryData(['hospitals', { ...filter, limit: nextLimit }], current);
  return true;
}

export function useHospitalsQuery(filter = {}) {
  const query = useQuery({
    queryKey: ['hospitals', filter],
    queryFn: ({ signal }) => getHospitalsPageData({ ...filter, abortSignal: signal }),
    staleTime: 30_000,
    // Old inactive page/prefix windows must not revive retired rows when count
    // clamps, a filter is revisited, or an actor returns to the directory.
    gcTime: 0,
    placeholderData: (previous, previousQuery) => (
      canReuseHospitalPrefix(previousQuery?.queryKey?.[1], filter) ? previous : undefined
    ),
  });

  return {
    hospitals: query.data?.data ?? [],
    count: query.data?.count ?? 0,
    stats: query.data?.stats ?? null,
    recent: query.data?.recent ?? [],
    loading: query.isLoading,
    isFetching: query.isFetching,
    isPlaceholderData: query.isPlaceholderData,
    error: query.error,
    refetch: query.refetch,
  };
}

/**
 * Returns a function that invalidates every hospitals query, forcing a refetch.
 * Use after create/update/delete mutations and on realtime change events.
 */
export function useInvalidateHospitals() {
  const queryClient = useQueryClient();
  return (options) => queryClient.invalidateQueries({ queryKey: ['hospitals'] }, options);
}

export default useHospitalsQuery;
