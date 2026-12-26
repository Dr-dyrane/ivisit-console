import { useEffect, useMemo, useRef, useState } from 'react';
import { useLoadMoreControl } from '../useLoadMoreControl';
import { resolveAdaptiveGroups } from '../../../utils/adaptiveGrouping';
import {
  getMobileAmbulanceStation,
  getMobileFleetKpis,
  getMobileFleetScopeCount,
  getMobileFleetTotals,
  hasMobileFleetFilters,
} from './mobileAmbulancesModel';

export const useMobileAmbulancesController = ({
  ambulances,
  loading,
  statistics,
  exactCount,
  filters,
  kpiFilter,
  hasMore,
  onLoadMore,
  isFetching,
  isAdmin,
  isOrgAdmin,
  selectionEnabled,
  selectedIds,
  warmingUp,
}) => {
  const observerTarget = useRef(null);
  const [activeAmbulance, setActiveAmbulance] = useState(null);

  const canManage = isAdmin || isOrgAdmin;
  const selectedIdSet = useMemo(() => new Set(selectedIds || []), [selectedIds]);
  const selectionMode = selectionEnabled && selectedIdSet.size > 0;
  const refetching = isFetching || false;
  const sourceAmbulances = useMemo(
    () => (Array.isArray(ambulances) ? ambulances : []),
    [ambulances]
  );

  const {
    armed,
    requestLoad,
    triggerLoad,
  } = useLoadMoreControl({ hasMore, loading, onLoadMore });

  useEffect(() => {
    if (!hasMore) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) triggerLoad();
      },
      { threshold: 0.1, rootMargin: '120px' }
    );

    if (observerTarget.current) observer.observe(observerTarget.current);
    return () => observer.disconnect();
  }, [hasMore, triggerLoad]);

  const totals = useMemo(
    () => getMobileFleetTotals(statistics, sourceAmbulances),
    [statistics, sourceAmbulances]
  );
  const ambulanceKPIs = useMemo(() => getMobileFleetKpis(totals), [totals]);
  // The route fetches an authoritative cumulative server window. Unioning
  // snapshots resurrects rows removed by filters or realtime state changes.
  const displayAmbulances = sourceAmbulances;
  const isBuffering = Boolean(loading);
  const showTopSectionLoading = warmingUp || (loading && displayAmbulances.length === 0);
  const scopeCount = getMobileFleetScopeCount(totals, kpiFilter, exactCount);
  const hasFilter = hasMobileFleetFilters(filters);

  const { groups: fleetGroups } = useMemo(() => resolveAdaptiveGroups(displayAmbulances, [
    {
      key: 'station',
      assign: getMobileAmbulanceStation,
      orphanLabel: 'Unassigned',
    },
    {
      type: 'coarse-recency',
      key: 'freshness',
      getDate: (ambulance) => ambulance.updated_at || ambulance.created_at,
    },
  ]), [displayAmbulances]);

  return {
    observerTarget,
    activeAmbulance,
    setActiveAmbulance,
    canManage,
    selectedIdSet,
    selectionMode,
    refetching,
    totals,
    ambulanceKPIs,
    displayAmbulances,
    isBuffering,
    showTopSectionLoading,
    scopeCount,
    hasFilter,
    fleetGroups,
    armed,
    requestLoad,
  };
};
