import { useCallback } from 'react';
import { hashKey, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getSubscriptionsPage,
  SUBSCRIPTION_PROJECTION_ERROR_MESSAGE,
} from '../services/subscriptionService';

export function canReuseSubscriberPrefix(previous, next) {
  if (!previous?.compact || !next?.compact || previous.offset !== 0 || next.offset !== 0) return false;
  const { limit: before, ...oldScope } = previous;
  const { limit: after, ...newScope } = next;
  return after > before && hashKey([oldScope]) === hashKey([newScope]);
}

export function useSubscriptionsQuery(filter = {}) {
  const query = useQuery({
    queryKey: ['subscriptions', filter],
    queryFn: ({ signal }) => getSubscriptionsPage({ ...filter, abortSignal: signal }),
    staleTime: 30_000,
    gcTime: 0,
    placeholderData: (previous, oldQuery) => canReuseSubscriberPrefix(oldQuery?.queryKey?.[1], filter) ? previous : undefined,
  });

  const projection = query.data;
  const projectionError = projection?.failed || query.error
    ? new Error(SUBSCRIPTION_PROJECTION_ERROR_MESSAGE)
    : projection?.denied
      ? new Error('Subscriber access is unavailable for this role.')
      : null;

  return {
    subscribers: projection?.data ?? [],
    count: projection?.count ?? 0,
    stats: projection?.stats ?? null,
    denied: Boolean(projection?.denied),
    failed: Boolean(projection?.failed),
    reason: projection?.reason ?? null,
    loading: query.isLoading,
    isFetching: query.isFetching,
    isPlaceholderData: query.isPlaceholderData,
    error: projectionError,
    refetch: query.refetch,
  };
}

export function useInvalidateSubscriptions() {
  const queryClient = useQueryClient();
  return useCallback(
    () => queryClient.invalidateQueries({ queryKey: ['subscriptions'] }),
    [queryClient]
  );
}

export default useSubscriptionsQuery;
