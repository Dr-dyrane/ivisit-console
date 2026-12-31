import React, { useEffect, useRef, useState } from 'react';
import { PullToRefresh } from './PullToRefresh';
import { MobilePageShell } from './MobilePageShell';
import { GroupedList } from './canon/GroupedList';
import { DirectoryDisclosure } from '../console/DirectoryDisclosure';
import { getRequestDirectorySignal, hasActiveRequestFilters } from '../pages/requests/requestPageModel';
import { UpdatingPillRow, useSkeletonWarmup } from './canon/Loading';
import { canonicalizeEmergencyStatus } from '../../utils/emergencyStatus';
import { MobileEmergencyList, MobileRequestRow } from './requests/MobileEmergencyList';
import { MobileEmergencyDetailSheet } from './requests/MobileEmergencyDetailSheet';
import { revealRequestRow } from '../pages/requests/revealRequestRow';
import { useNavigation } from '../../contexts/NavigationContext';
import { usePaneFocus, useTabletLayoutMode } from '../tablet/useTabletLayoutMode';
import { useScrollEdgeFade } from '../../hooks/useScrollEdgeFade';
import { groupByRecency } from '../../utils/groupByRecency';
import { getRequestActivityTimestamp } from '../../utils/requestDisplay';
import { useMobileEmergencyController } from './requests/useMobileEmergencyController';
import {useMapRecordReturn} from '../../app/mapRecordReturn';

// Compatibility facade for existing imports. Requests-only state and presentation
// live under ./requests so this entry retains the public component contract.
// grammar:loadmore-append=useMobileEmergencyController-accumulatorRef
export const MobileEmergency = ({
  adaptiveTablet = false,
  emergencies,
  loading,
  isFetching = false,
  isPlaceholderData = false,
  statistics,
  filters,
  setFilters,
  onView,
  incomingRequestId,
  deepLinkKey,
  deepLinkPending = false,
  deepLinkTargetId,
  deepLinkUnavailable = false,
  onFocusedRequestIdChange,
  onIncomingRequestHandled,
  onDispatch,
  onComplete,
  onProcessCash,
  onCancel,
  onRefresh,
  onViewAnalytics,
  createAction,
  canManageRequests,
  canOpenFinance = false,
  includeMine = false,
  canCompleteRequest,
  onOpenFilters,
  filterSheetOpen = false,
  analyticsOpen = false,
  hasMore,
  onLoadMore,
  currentPage = 1,
  sourceIsPrefix=false,
  loadError,
  onRetry,
  kpiFilter,
  setKpiFilter,
  onFollowRequestStatus,
  scopeIntentRevision = 0,
  selectionEnabled = false,
  selectedIds = [],
  onSelect,
  onSelectAll,
  onBulkCancel,
  cancellableCount = 0,
}) => {
  const warmingUp = useSkeletonWarmup();
  const explicitId = useRef(null);
  const controller = useMobileEmergencyController({
    emergencies,
    loading,
    isPlaceholderData,
    statistics,
    filters,
    setFilters,
    filterSheetOpen,
    analyticsOpen,
    hasMore,
    onLoadMore,
    currentPage,
    sourceIsPrefix,
    kpiFilter,
    selectionEnabled,
    selectedIds,
    warmingUp,
    includeMine,
    scopeIntentRevision,
    onFollowRequestStatus: (follow, record) => {
      explicitId.current = record.id;
      onFollowRequestStatus?.(follow);
    },
  });

  const {
    displayItems,
    selectedIdSet,
    selectionMode,
    setActiveRequestId,
    showSkeleton,
  } = controller;
  const { usesCompactNavigation } = useNavigation();
  const tabletMode = useTabletLayoutMode({ pairedDirectory: true });
  const directoryScrollRef = useRef(null);
  usePaneFocus(adaptiveTablet ? tabletMode : null, directoryScrollRef);
  useScrollEdgeFade(directoryScrollRef, adaptiveTablet);
  const [detailCollapsed, setDetailCollapsed] = useState(false);
  const activeId = controller.activeRequestId;
  const busy = controller.inlineDispatch?.phase === 'pending' || controller.inlineDispatch?.phase === 'uncertain';
  const [consumedDeepLinkKey, setConsumedDeepLinkKey] = useState(null);
  const linkUnconsumed = Boolean(deepLinkKey && consumedDeepLinkKey !== deepLinkKey);
  const awaitingTarget = linkUnconsumed && (deepLinkPending || Boolean(deepLinkTargetId && controller.activeRequest?.id !== deepLinkTargetId));
  const unavailableTarget = linkUnconsumed && deepLinkUnavailable;
  const detailBlocked = awaitingTarget || unavailableTarget;
  useEffect(() => {
    if (!deepLinkKey && consumedDeepLinkKey) setConsumedDeepLinkKey(null);
    if (linkUnconsumed && deepLinkTargetId && controller.activeRequest?.id === deepLinkTargetId) setConsumedDeepLinkKey(deepLinkKey);
  }, [linkUnconsumed, deepLinkTargetId, controller.activeRequest?.id, deepLinkKey, consumedDeepLinkKey]);
  const lastScopeIntent = useRef(scopeIntentRevision);
  useEffect(() => {
    if (adaptiveTablet) onFocusedRequestIdChange?.(detailBlocked ? null : activeId);
  }, [adaptiveTablet, onFocusedRequestIdChange, detailBlocked, activeId]);
  useEffect(() => {
    if (incomingRequestId && !busy && !deepLinkPending && (!linkUnconsumed || incomingRequestId===deepLinkTargetId)) {
      explicitId.current = incomingRequestId;
      lastScopeIntent.current = scopeIntentRevision;
      setDetailCollapsed(false);
      setActiveRequestId(incomingRequestId);
      onIncomingRequestHandled?.(false);
    }
  },[incomingRequestId,setActiveRequestId,onIncomingRequestHandled,busy,deepLinkPending,linkUnconsumed,deepLinkTargetId,scopeIntentRevision]);
  useEffect(() => {
    if (!adaptiveTablet || tabletMode !== 'split' || incomingRequestId || linkUnconsumed || busy || showSkeleton || loading || isFetching || isPlaceholderData || loadError) return;
    const userChangedScope = lastScopeIntent.current !== scopeIntentRevision;
    lastScopeIntent.current = scopeIntentRevision;
    if (userChangedScope) explicitId.current = null;
    // Keep an explicitly linked record through the initial all-to-pending KPI
    // transition. The directory must never substitute a different actionable record.
    if (explicitId.current) return;
    const activeVisible = displayItems.some(item=>item.id===activeId);
    const retainActive = activeId && (activeVisible || controller.inlineDispatch || hasMore);
    if (detailCollapsed) {
      if (activeId && !retainActive) setActiveRequestId(null);
      return;
    }
    if (retainActive) return;
    const first = groupByRecency(displayItems, getRequestActivityTimestamp, item=>canonicalizeEmergencyStatus(item.status,null))[0]?.items[0];
    setActiveRequestId(first?.id || null);
  },[adaptiveTablet, tabletMode, detailCollapsed, incomingRequestId, busy, showSkeleton, loading, isFetching, isPlaceholderData, loadError, scopeIntentRevision, activeId, displayItems, setActiveRequestId, controller.inlineDispatch, hasMore, linkUnconsumed]);
  const showDetail = Boolean(controller.activeRequest) && !detailCollapsed && !detailBlocked;
  const lastVisibleRequest=useRef(null);
  const requestGroups = groupByRecency(displayItems, getRequestActivityTimestamp, item=>canonicalizeEmergencyStatus(item.status,null));
  const requestGroupDay = new Map(requestGroups.flatMap(group=>group.items.map(item=>[item.id,group.key==='today'?'Today':group.key==='yesterday'?'Yesterday':null])));
  const visibleOrder = requestGroups.flatMap(group=>group.items);
  const visibleIndex = visibleOrder.findIndex(item=>item.id===(activeId || lastVisibleRequest.current));
  const activeActivity = getRequestActivityTimestamp(controller.activeRequest);
  useEffect(()=>{
    if(activeId)lastVisibleRequest.current=activeId;
    if(!lastVisibleRequest.current || (showDetail && (!adaptiveTablet || tabletMode==='stacked')) || showSkeleton || loading)return;
    const frame=requestAnimationFrame(()=>revealRequestRow(lastVisibleRequest.current,'data-mobile-request-row',directoryScrollRef.current||document));
    return()=>cancelAnimationFrame(frame);
  },[activeId,visibleIndex,activeActivity,showDetail,adaptiveTablet,tabletMode,showSkeleton,loading]);
  const returnToMap=useMapRecordReturn();
  const dismissTabletDetail = () => {
    if (busy) return;
    if(returnToMap?.())return;
    if (tabletMode === 'split') setDetailCollapsed(true);
    else {explicitId.current = null;setActiveRequestId(null);}
    requestAnimationFrame(()=>{
      const row = [...(directoryScrollRef.current?.querySelectorAll('[data-mobile-request-row]') || [])].find(node => node.dataset.mobileRequestRow===activeId);
      (row || directoryScrollRef.current)?.focus({preventScroll:true});
    });
  };
  const lead = getRequestDirectorySignal({ stats: statistics, kpiFilter, loadError, loading: showSkeleton, filters });
  const signalTarget = lead.target;
  const handleOpenRequest = (request) => {
    if (awaitingTarget || (adaptiveTablet && busy)) return;
    if (unavailableTarget) setConsumedDeepLinkKey(deepLinkKey);
    explicitId.current = null;
    setDetailCollapsed(false);
    setActiveRequestId(request.id);
  };

  const directory = (
        <MobileEmergencyList
          adaptiveTablet={adaptiveTablet}
          controller={controller}
          loading={loading}
          isFetching={isFetching}
          filters={filters}
          setFilters={setFilters}
          kpiFilter={kpiFilter}
          setKpiFilter={setKpiFilter}
          canOpenStatistics={canOpenFinance}
          canManageRequests={canManageRequests}
          canCompleteRequest={canCompleteRequest}
          onOpenFilters={onOpenFilters}
          onViewAnalytics={onViewAnalytics}
          filterSheetOpen={filterSheetOpen}
          analyticsOpen={analyticsOpen}
          selectionEnabled={selectionEnabled}
          onSelectAll={onSelectAll}
          onBulkCancel={onBulkCancel}
          cancellableCount={cancellableCount}
          loadError={loadError}
          onRetry={onRetry}
          hasMore={hasMore}
          heading={(controls) => (
            <DirectoryDisclosure addControl={createAction} headline={lead.headline} lead={lead}
              hasFilter={hasActiveRequestFilters(filters)}
              onSignalActivate={showSkeleton ? undefined : loadError ? onRetry : signalTarget ? () => setKpiFilter?.(signalTarget) : undefined}
              actionLabel={loadError ? 'Retry requests' : signalTarget === 'all' ? 'Show all requests' : 'Show this request scope'} findTitle="Find requests">
              {controls}
            </DirectoryDisclosure>
          )}
          updatingPill={<UpdatingPillRow show={isFetching && !showSkeleton} />}
          groupedList={(
            <GroupedList
              hairlineInset={52}
              groupLabel={(key,label)=>key==="active_now"&&kpiFilter==="pending"?"Awaiting review":label}
              items={displayItems}
              isPinned={request=>request.id===activeId||request.id===controller.followedOutsidePageId||selectedIdSet.has(request.id)}
              getDate={getRequestActivityTimestamp}
              resolveGroups={()=>requestGroups}
              getStatus={(request) => canonicalizeEmergencyStatus(request.status, null)}
              renderRow={(request) => (
                <MobileRequestRow
                  request={request}
                  groupDay={requestGroupDay.get(request.id)}
                  onOpen={handleOpenRequest}
                  current={adaptiveTablet && showDetail && request.id === activeId}
                  inlineDetail={adaptiveTablet}
                  selectable={selectionEnabled && request.id!==controller.followedOutsidePageId}
                  selected={selectedIdSet.has(request.id)}
                  selectionMode={selectionMode}
                  onToggleSelect={(item) => item.id!==controller.followedOutsidePageId && onSelect?.(item.id, !selectedIdSet.has(item.id))}
                  onLongPress={(item) => item.id!==controller.followedOutsidePageId && onSelect?.(item.id, true)}
                />
              )}
            />
          )}
        />
  );
  const detail = !detailBlocked && (
        <MobileEmergencyDetailSheet
          embedded={adaptiveTablet}
          onClose={adaptiveTablet || returnToMap ? dismissTabletDetail : undefined}
          collapse={adaptiveTablet && tabletMode === 'split'}
          collapseAsClose={!usesCompactNavigation}
          controller={controller}
          canManageRequests={canManageRequests}
          canOpenFinance={canOpenFinance}
          canCompleteRequest={canCompleteRequest}
          onView={onView}
          onDispatch={onDispatch}
          onComplete={onComplete}
          onProcessCash={onProcessCash}
          onCancel={onCancel}
          onRefresh={onRefresh}
        />
  );
  if (adaptiveTablet) return (
    <div className="tablet-request-layout" data-tablet-request-layout={tabletMode} data-tablet-dock={usesCompactNavigation?true:undefined} data-tablet-detail-collapsed={detailCollapsed?true:undefined}>
      <section ref={directoryScrollRef} aria-label="Request directory" data-scroll-edge-fade data-tablet-primary-pane data-scroll-owner="primary" tabIndex={-1} inert={tabletMode==='stacked'&&showDetail} hidden={tabletMode==='stacked'&&showDetail} className="min-w-0 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar">
        <PullToRefresh onRefresh={onRefresh}>
          <MobilePageShell animatePageLoad={false} contentClassName="relative min-h-0 overflow-hidden px-0 pt-8 text-foreground">{directory}</MobilePageShell>
        </PullToRefresh>
      </section>
      <section aria-label="Request management" data-tablet-detail-pane data-scroll-owner="detail" inert={detailCollapsed} hidden={detailCollapsed||tabletMode==='stacked'&&!showDetail} className="min-w-0 min-h-0 flex flex-col overflow-hidden">
        {controller.activeRequest && !detailBlocked ? detail : <div className="flex min-h-48 flex-1 items-center justify-center text-sm text-muted-foreground" role="status">{awaitingTarget?'Loading requested record…':unavailableTarget?'This request is unavailable to your account':loading||isFetching||showSkeleton?'Loading request…':loadError?'Requests could not load':displayItems.length?'No request selected':'No requests found'}</div>}
      </section>
    </div>
  );
  return (
    <PullToRefresh onRefresh={onRefresh}>
      <MobilePageShell animatePageLoad={false} contentClassName="relative min-h-[calc(100dvh-3rem)] overflow-hidden px-0 pb-32 pt-8 text-foreground">
        {directory}
        {detail}
      </MobilePageShell>
    </PullToRefresh>
  );
};
