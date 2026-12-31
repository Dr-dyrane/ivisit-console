import { useCallback, useEffect, useMemo, useState } from 'react';
import { usePublishNavigationCount } from '../../../hooks/usePublishNavigationCount';
import { usePagination } from '../../../hooks/usePagination';
import { useEmergencyQuery } from '../../../hooks/useEmergencyQuery';
import {
  buildRequestsServiceFilter,
  EMPTY_REQUEST_FILTERS,
  getDefaultRequestKpi,
  hasActiveRequestFilters,
} from './requestPageModel';

export const useEmergencyRequestsQueryState = ({ authReady, initialKpi = null }) => {
  const pagination = usePagination(20,{accumulates:true});
  const setRequestTotalCount = pagination.setTotalCount;
  const [requestStats, setRequestStats] = useState(null);
  const [filters, setFilterState] = useState(EMPTY_REQUEST_FILTERS);
  const [kpiFilter, setKpiFilterState] = useState(initialKpi);
  // A derived default KPI may change when statistics arrive. Only a real user
  // filter/sort action may release an explicitly linked record.
  const [scopeIntentRevision, setScopeIntentRevision] = useState(0);
  const resetPage = pagination.resetPagination;
  const setFilters = useCallback((next) => {
    resetPage();
    setScopeIntentRevision(revision => revision + 1);
    setFilterState(next);
  }, [resetPage]);
  const setKpiFilter = useCallback((next) => {
    resetPage();
    setScopeIntentRevision(revision => revision + 1);
    setKpiFilterState(next);
  }, [resetPage]);
  const followRequestStatus = useCallback(({kpi, clearStatus}) => {
    resetPage();
    setKpiFilterState(kpi || 'all');
    if (clearStatus) setFilterState(previous => ({ ...previous, status: [] }));
    // This is a confirmed lifecycle handoff, not a new user scope intent.
  }, [resetPage]);
  const [sortConfig, setSortConfig] = useState({ key: 'updated_at', direction: 'desc' });

  const selectedKpiFilter = useMemo(
    () => kpiFilter || getDefaultRequestKpi(requestStats),
    [kpiFilter, requestStats]
  );
  const queryFilter = useMemo(() => ({
    ...buildRequestsServiceFilter(filters),
    kpiFilter: selectedKpiFilter,
    limit:pagination.loadLimit,
    offset:0,
    sortKey: sortConfig.key,
    sortDirection: sortConfig.direction,
    quiet: true,
  }), [
    filters,
    pagination.loadLimit,
    pagination.itemsPerPage,
    pagination.paginationRange.start,
    selectedKpiFilter,
    sortConfig.direction,
    sortConfig.key,
  ]);

  const {
    requests,
    count,
    stats,
    loading: queryLoading,
    isFetching,
    isPlaceholderData,
    error: queryError,
    refetch,
  } = useEmergencyQuery(queryFilter, { enabled: authReady });

  usePublishNavigationCount('/emergencies', queryError ? null : stats?.total,
    authReady && !queryLoading && !isFetching && !isPlaceholderData && !hasActiveRequestFilters(filters));
  const loading = !authReady || queryLoading;
  const loadError = queryError ? 'Check your connection and try again.' : null;
  const fetchRequests = refetch;

  useEffect(() => {
    if (queryError) console.error('[requests] load failed:', queryError);
  }, [queryError]);

  useEffect(() => {
    setRequestStats(stats || null);
  }, [stats]);

  useEffect(() => {
    setRequestTotalCount(count || 0);
  }, [count, setRequestTotalCount]);

  const handleSort = useCallback((key) => {
    resetPage();
    setScopeIntentRevision(revision => revision + 1);
    setSortConfig((current) => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  }, [resetPage]);

  return {
    requests,
    loading,
    isFetching,
    isPlaceholderData,
    requestStats,
    filters,
    setFilters,
    selectedKpiFilter,
    setKpiFilter,
    followRequestStatus,
    scopeIntentRevision,
    pagination,
    loadError,
    fetchRequests,
    sortConfig,
    handleSort,
    queryFilter,
  };
};
