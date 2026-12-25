import { useEffect, useMemo, useRef, useState } from 'react';
import { useFeedback } from '../../../hooks/useFeedback';
import { useEmergencyRequestQuery } from '../../../hooks/useEmergencyQuery';
import { useReverseGeocode } from '../../../hooks/useReverseGeocode';
import { fetchRequestVisitIdentity } from '../../../utils/visitContextUtils';
import { buildEmergencyRenderProjection } from '../../../utils/emergencyRequestMapper';
import { useStableList } from '../useStableList';
import { useLoadMoreControl } from '../useLoadMoreControl';
import { LOAD_MORE_ROOT_MARGIN } from '../canon/constants';
import {
  getMobileRequestKpiValue,
  hasMobileRequestFilters,
  MOBILE_REQUEST_KPIS,
} from './mobileEmergencyModel';

const mergeEmergencyPage = (accumulated, incoming) => {
  const indexById = new Map(accumulated.map((request, index) => [request.id, index]));
  let next = accumulated;

  incoming.forEach((request) => {
    const index = indexById.get(request.id);
    if (index === undefined) {
      if (next === accumulated) next = [...accumulated];
      indexById.set(request.id, next.length);
      next.push(request);
      return;
    }
    if (next[index] !== request) {
      if (next === accumulated) next = [...accumulated];
      next[index] = request;
    }
  });

  return next;
};

export const useMobileEmergencyController = ({
  emergencies,
  loading,
  isPlaceholderData = false,
  statistics,
  filters,
  setFilters,
  filterSheetOpen,
  analyticsOpen,
  hasMore,
  onLoadMore,
  currentPage,
  kpiFilter,
  selectionEnabled,
  selectedIds,
  warmingUp,
  includeMine = false,
}) => {
  const observerTarget = useRef(null);
  const [activeRequestId, setActiveRequestId] = useState(null);
  const { triggerFromEvent } = useFeedback();
  const selectedIdSet = useMemo(() => new Set(selectedIds || []), [selectedIds]);
  const selectionMode = selectionEnabled && selectedIdSet.size > 0;
  const accumulatorRef = useRef([]);
  if (!loading && !isPlaceholderData && Array.isArray(emergencies)) {
    if (currentPage <= 1) {
      accumulatorRef.current = emergencies;
    } else {
      accumulatorRef.current = mergeEmergencyPage(accumulatorRef.current, emergencies);
    }
  }
  const accumulatedActiveRequest = activeRequestId
    ? accumulatorRef.current.find((request) => request.id === activeRequestId) || null
    : null;
  const activeRequestQuery = useEmergencyRequestQuery(activeRequestId);
  const serverActiveRequest = activeRequestQuery.request?.id === activeRequestId
    ? activeRequestQuery.request
    : null;
  const activeRequest = activeRequestQuery.isSuccess
    ? serverActiveRequest
    : accumulatedActiveRequest;
  const [identityContext, setIdentityContext] = useState(null);
  // Only resolve a linked profile after the scoped request query authorizes this record.
  useEffect(() => {
    if (!activeRequestQuery.isSuccess || !serverActiveRequest?.user_id) return undefined;
    let current = true;
    fetchRequestVisitIdentity({ request: serverActiveRequest }).then(context => {
      if (current) setIdentityContext({ request: serverActiveRequest, identity: context.identity });
    }).catch(() => {
      if (current) setIdentityContext(null);
    });
    return () => { current = false; };
  }, [activeRequestQuery.isSuccess, serverActiveRequest]);
  const identityProjection = activeRequestQuery.isSuccess && identityContext?.request === serverActiveRequest
    ? identityContext.identity : null;
  const accumulatedRequests = accumulatorRef.current;
  const requestItems = useMemo(() => {
    if (!activeRequestId || !activeRequestQuery.isSuccess) return accumulatedRequests;
    const activeIndex = accumulatedRequests.findIndex((request) => request.id === activeRequestId);
    if (activeIndex < 0) return accumulatedRequests;
    if (!serverActiveRequest) {
      return accumulatedRequests.filter((request) => request.id !== activeRequestId);
    }
    if (accumulatedRequests[activeIndex] === serverActiveRequest) return accumulatedRequests;
    const nextRequests = [...accumulatedRequests];
    nextRequests[activeIndex] = serverActiveRequest;
    return nextRequests;
  }, [
    accumulatedRequests,
    activeRequestId,
    activeRequestQuery.isSuccess,
    serverActiveRequest,
  ]);

  useEffect(() => {
    if (activeRequestId && activeRequestQuery.isSuccess && !serverActiveRequest) {
      accumulatorRef.current = accumulatorRef.current.filter(
        (request) => request.id !== activeRequestId
      );
      setActiveRequestId(null);
    }
  }, [activeRequestId, activeRequestQuery.isSuccess, serverActiveRequest]);

  const { displayItems } = useStableList(requestItems, loading);
  const { armed, requestLoad, triggerLoad } = useLoadMoreControl({ hasMore, loading, onLoadMore });
  const showSkeleton = warmingUp || (isPlaceholderData && currentPage === 1) || (loading && displayItems.length === 0);
  const activeCoordinates = useMemo(() => (
    activeRequest
      ? buildEmergencyRenderProjection(activeRequest).locationDisplay.coordinates
      : null
  ), [activeRequest]);
  const { place: activePlace } = useReverseGeocode(activeCoordinates);

  useEffect(() => {
    if (!hasMore) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) triggerLoad();
      },
      { threshold: 0.1, rootMargin: LOAD_MORE_ROOT_MARGIN }
    );
    if (observerTarget.current) observer.observe(observerTarget.current);
    return () => observer.disconnect();
  }, [hasMore, triggerLoad]);

  const kpis = useMemo(() => MOBILE_REQUEST_KPIS.filter((item) => includeMine || item.id !== 'mine').map((item) => ({
    ...item,
    value: getMobileRequestKpiValue({ id: item.id, statistics, emergencies }),
  })), [emergencies, statistics, includeMine]);
  const totalRequests = getMobileRequestKpiValue({
    id: kpiFilter || 'pending',
    statistics,
    emergencies,
  });
  const kpiEmptyCause = Boolean(kpiFilter && kpiFilter !== 'all')
    && !filters?.search
    && !hasMobileRequestFilters(filters);
  const kpiEmptyLabel = MOBILE_REQUEST_KPIS.find((item) => item.id === kpiFilter)?.label || 'selected';

  return {
    observerTarget,
    activeRequestId,
    activeRequest,
    identityProjection,
    setActiveRequestId,
    activePlace,
    triggerFromEvent,
    selectedIdSet,
    selectionMode,
    displayItems,
    armed,
    requestLoad,
    showSkeleton,
    kpis,
    totalRequests,
    kpiEmptyCause,
    kpiEmptyLabel,
  };
};
