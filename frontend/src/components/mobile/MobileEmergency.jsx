import React, { useEffect } from 'react';
import { PullToRefresh } from './PullToRefresh';
import { MobilePageShell } from './MobilePageShell';
import { GroupedList, ROW_IDENTITY_TONES } from './canon/GroupedList';
import { SignalEyebrow } from '../console/SignalPanel';
import { getRequestSignal } from '../pages/requests/requestPageModel';
import { Activity } from 'lucide-react';
import { UpdatingPillRow, useSkeletonWarmup } from './canon/Loading';
import { MobileHeading } from './canon/MobileHero';
import { canonicalizeEmergencyStatus } from '../../utils/emergencyStatus';
import { MobileEmergencyList, MobileRequestRow } from './requests/MobileEmergencyList';
import { MobileEmergencyDetailSheet } from './requests/MobileEmergencyDetailSheet';
import { useMobileEmergencyController } from './requests/useMobileEmergencyController';

// Compatibility facade for existing imports. Requests-only state and presentation
// live under ./requests so this entry retains the public component contract.
// grammar:loadmore-append=useMobileEmergencyController-accumulatorRef
export const MobileEmergency = ({
  emergencies,
  loading,
  isFetching = false,
  isPlaceholderData = false,
  statistics,
  filters,
  setFilters,
  onView,
  incomingRequestId,
  onIncomingRequestHandled,
  onDispatch,
  onComplete,
  onProcessCash,
  onCancel,
  onRefresh,
  onViewAnalytics,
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
  loadError,
  onRetry,
  kpiFilter,
  setKpiFilter,
  selectionEnabled = false,
  selectedIds = [],
  onSelect,
  onSelectAll,
  onBulkCancel,
  cancellableCount = 0,
}) => {
  const warmingUp = useSkeletonWarmup();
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
    kpiFilter,
    selectionEnabled,
    selectedIds,
    warmingUp,
    includeMine,
  });

  const {
    displayItems,
    selectedIdSet,
    selectionMode,
    setActiveRequestId,
    showSkeleton,
    totalRequests,
  } = controller;
  useEffect(()=>{if(incomingRequestId){setActiveRequestId(incomingRequestId);onIncomingRequestHandled?.(false);}},[incomingRequestId,setActiveRequestId,onIncomingRequestHandled]);
  const activeScope = kpiFilter || 'pending';
  const signalScope = Number(statistics?.pending) > 0 ? 'pending' : activeScope;
  const signal = getRequestSignal({ stats: statistics, requests: displayItems, kpiFilter: signalScope, loadError });
  const signalTarget = activeScope === signalScope ? 'all' : signalScope;
  const lead = showSkeleton ? { label: 'Loading', tone: 'muted', icon: Activity }
    : loadError ? { label: 'Refresh needed', tone: 'danger', icon: Activity }
    : !statistics ? { label: 'Request status unavailable', tone: 'muted', icon: Activity }
    : signalScope === 'pending' && Number(statistics?.pending) > 0 ? { ...signal, label: signal.headline } : signal;
  const handleOpenRequest = (request) => setActiveRequestId(request.id);

  return (
    <PullToRefresh onRefresh={onRefresh}>
      <MobilePageShell
        animatePageLoad={false}
        contentClassName="relative min-h-[calc(100dvh-3rem)] overflow-hidden px-0 pb-32 pt-8 text-foreground"
      >
        <MobileEmergencyList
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
          heading={(
            <MobileHeading
              title="Requests"
              noun="request"
              count={totalRequests}
              summary={showSkeleton || loadError ? null : `${totalRequests} request${totalRequests === 1 ? '' : 's'} in this view`}
              leading={<SignalEyebrow label={lead.label} icon={lead.icon}
                className={`inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-xs font-semibold ${ROW_IDENTITY_TONES[({ clear: 'success', info: 'primary' })[lead.tone] || lead.tone] || ROW_IDENTITY_TONES.muted}`}
                onActivate={showSkeleton ? undefined : loadError ? onRetry : statistics ? () => setKpiFilter?.(signalTarget) : undefined}
                actionLabel={loadError ? 'Retry requests' : signalTarget === 'all' ? 'Show all requests' : 'Show this request scope'}/>}
              showSkeleton={showSkeleton}
              failedEmpty={Boolean(loadError) && displayItems.length === 0}
            />
          )}
          updatingPill={<UpdatingPillRow show={isFetching && !showSkeleton} />}
          groupedList={(
            <GroupedList
              hairlineInset={52}
              items={displayItems}
              getDate={(request) => request.created_at}
              getStatus={(request) => canonicalizeEmergencyStatus(request.status, null)}
              renderRow={(request) => (
                <MobileRequestRow
                  request={request}
                  onOpen={handleOpenRequest}
                  selectable={selectionEnabled}
                  selected={selectedIdSet.has(request.id)}
                  selectionMode={selectionMode}
                  onToggleSelect={(item) => onSelect?.(item.id, !selectedIdSet.has(item.id))}
                  onLongPress={(item) => onSelect?.(item.id, true)}
                />
              )}
            />
          )}
        />
        <MobileEmergencyDetailSheet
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
      </MobilePageShell>
    </PullToRefresh>
  );
};
