import { useEffect, useMemo, useRef, useState } from 'react';
import { useSelectedEmergencyDetail } from './useSelectedEmergencyDetail';
import { useStableList } from '../useStableList';
import { useLoadMoreControl } from '../useLoadMoreControl';
import { LOAD_MORE_ROOT_MARGIN } from '../canon/constants';
import {
  getMobileRequestKpiValue,
  getRequestStatusFollow,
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
  sourceIsPrefix=false,
  kpiFilter,
  selectionEnabled,
  selectedIds,
  warmingUp,
  includeMine = false,
  scopeIntentRevision = 0,
  listPageScope = null,
  onFollowRequestStatus,
}) => {
  const observerTarget = useRef(null);
  const [activeRequestId, setActiveRequestId] = useState(null);
  const selectedIdSet = useMemo(() => new Set(selectedIds || []), [selectedIds]);
  const selectionMode = selectionEnabled && selectedIdSet.size > 0;
  const accumulatorRef = useRef([]);
  if (!loading && !isPlaceholderData && Array.isArray(emergencies)) {
    if (sourceIsPrefix || currentPage <= 1) {
      accumulatorRef.current = emergencies;
    } else {
      accumulatorRef.current = mergeEmergencyPage(accumulatorRef.current, emergencies);
    }
  }
  const accumulatedActiveRequest = activeRequestId
    ? accumulatorRef.current.find((request) => request.id === activeRequestId) || null
    : null;
  // Preserve a genuinely selected row displaced by a live reorder on the
  // same server page. A deliberate filter/sort/page change releases it.
  const retainedSelection = useRef(null);
  const selectionScope = JSON.stringify([scopeIntentRevision, listPageScope]);
  if (retainedSelection.current?.id !== activeRequestId || retainedSelection.current?.scope !== selectionScope) {
    retainedSelection.current = null;
  }
  if (accumulatedActiveRequest) retainedSelection.current = { id: activeRequestId, scope: selectionScope };
  const retainedInScope = Boolean(retainedSelection.current);
  const { activeRequestQuery, serverActiveRequest, activeRequest, identityProjection,
    activeLocationLabel, activeDestinationLabel, triggerFromEvent, inlineDispatch,
    runInlineDispatch, refreshInlineDispatch, dismissInlineDispatch } =
    useSelectedEmergencyDetail(activeRequestId, accumulatedActiveRequest);
  const previousStatus = useRef(null);
  const [followed, setFollowed] = useState(null);
  useEffect(() => {
    // Readbacks and realtime use the existing scoped record query. A manual
    // scope/selection change establishes a fresh baseline, never auto-jumps.
    if (!activeRequestQuery.isSuccess || !serverActiveRequest) return;
    const prior = previousStatus.current;
    previousStatus.current = { record: serverActiveRequest, scopeIntentRevision };
    if (!prior || prior.scopeIntentRevision !== scopeIntentRevision || !onFollowRequestStatus) return;
    const follow = getRequestStatusFollow(prior.record, serverActiveRequest, kpiFilter, filters?.status);
    if (follow) {
      setFollowed({id:serverActiveRequest.id, scopeIntentRevision});
      onFollowRequestStatus(follow, serverActiveRequest);
    }
  }, [activeRequestQuery.isSuccess, serverActiveRequest, kpiFilter, filters?.status, scopeIntentRevision, onFollowRequestStatus]);
  const following = followed?.id === activeRequestId && followed?.scopeIntentRevision === scopeIntentRevision;
  const accumulatedRequests = accumulatorRef.current;
  const requestItems = useMemo(() => {
    if (!activeRequestId || !activeRequestQuery.isSuccess) return accumulatedRequests;
    const activeIndex = accumulatedRequests.findIndex((request) => request.id === activeRequestId);
    if (activeIndex < 0) return (following || retainedInScope) && serverActiveRequest ? [serverActiveRequest, ...accumulatedRequests] : accumulatedRequests;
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
    following,
    retainedInScope,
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
    inlineDispatch,
    runInlineDispatch,
    refreshInlineDispatch,
    dismissInlineDispatch,
    identityProjection,
    setActiveRequestId,
    activeLocationLabel,
    activeDestinationLabel,
    triggerFromEvent,
    selectedIdSet,
    selectionMode,
    displayItems,
    requestItems,
    followedOutsidePageId: (following || retainedInScope) && serverActiveRequest && !accumulatedActiveRequest ? activeRequestId : null,
    armed,
    requestLoad,
    showSkeleton,
    kpis,
    totalRequests,
    kpiEmptyCause,
    kpiEmptyLabel,
  };
};
