import React from 'react';
import {
  AlertCircle,
  Ban,
  ClipboardCheck,
} from 'lucide-react';
import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import { requestIdentity, requestStatusMarker, requestScanMarkerTone } from '../../../constants/recordIdentity';
import { MobileKPIStrip } from '../MobileKPIStrip';
import {
  MobileListEnd,
  MobileListEmpty,
  MobileListLoadMore,
  MobileListLoadingMore,
} from '../MobileListStates';
import { MobileSelectionBar } from '../MobileSelectionBar';
import { MobileListRow, SearchRow, SkeletonGroupPanel } from '../canon';
import { buildEmergencyRenderProjection, isCashPaymentMethod } from '../../../utils/emergencyRequestMapper';
import { formatRequestDayTime, formatRequestListTimestamp, getRequestActivityTimestamp, isUnsettledCashRequest } from '../../../utils/requestDisplay';
import { buildEmergencyLifecyclePresentation } from '../../pages/requests/emergencyLifecyclePresentation';
import {
  getMobileRequestAvatarClass,
  getMobileRequestServiceLabel,
  getMobileRequestTypeIcon,
  hasMobileRequestFilters,
} from './mobileEmergencyModel';

// Keep the decorative component identity stable during row refreshes.
const spatialIconByType = new Map();
const getSpatialIcon = (Icon) => {
  if (!spatialIconByType.has(Icon)) {
    spatialIconByType.set(Icon, ({size}) => <SpatialRecordGlyph kind="request" icon={Icon} size={size}/>);
  }
  return spatialIconByType.get(Icon);
};

export const MobileEmergencyList = ({
  controller,
  adaptiveTablet = false,
  loading,
  isFetching,
  filters,
  setFilters,
  kpiFilter,
  setKpiFilter,
  canOpenStatistics = false,
  onOpenFilters,
  onViewAnalytics,
  filterSheetOpen,
  analyticsOpen,
  selectionEnabled,
  onSelectAll,
  onBulkCancel,
  cancellableCount,
  loadError,
  onRetry,
  hasMore,
  heading,
  updatingPill,
  groupedList,
}) => {
  const {
    observerTarget,
    selectedIdSet,
    displayItems,
    armed,
    requestLoad,
    showSkeleton,
    kpis,
    kpiEmptyCause,
    kpiEmptyLabel,
  } = controller;

  return (
    <>
      <div data-request-content-frame className="relative z-10 space-y-4">
        <section data-mobile-canvas-gutter className="px-4">
          {heading(<>
        <MobileKPIStrip
          wrap={false}
          animateOnMount={false}
          kpis={kpis}
          activeKpi={kpiFilter || 'pending'}
          onKpiClick={(id) => setKpiFilter?.(id)}
          loading={showSkeleton}
        />

          <SearchRow placeholder="Search ID or facility" searchAriaLabel="Search by request ID, facility, responder, or service" search={filters?.search || ''}
            onSearchCommit={(value) => setFilters?.(previous => ({ ...previous, search: value }))}
            entityLabel="requests" onOpenFilters={onOpenFilters} filterSheetOpen={filterSheetOpen}
            hasFilter={hasMobileRequestFilters(filters)}
            onOpenStats={canOpenStatistics ? onViewAnalytics : undefined}
            statsOpen={analyticsOpen} statsLabel="Open request statistics" />

          </>)}
        </section>

        <section data-mobile-canvas-gutter className="px-4">
          {updatingPill}

          <div className="mt-3 space-y-2">
            {selectionEnabled && (
              <MobileSelectionBar
                count={selectedIdSet.size}
                onSelectAll={() => onSelectAll?.(true)}
                onClear={() => onSelectAll?.(false)}
              >
                <button
                  type="button"
                  onClick={() => onBulkCancel?.()}
                  disabled={cancellableCount === 0}
                  aria-label={cancellableCount === 0 ? 'No cancellable requests selected' : `Cancel ${cancellableCount} request${cancellableCount === 1 ? '' : 's'}`}
                  className="flex h-8 items-center gap-1.5 rounded-button bg-destructive/12 px-3 text-[12px] font-semibold text-destructive transition-transform active:scale-95 disabled:opacity-40"
                >
                  <Ban className="h-3.5 w-3.5" />
                  Cancel{cancellableCount > 0 ? ` ${cancellableCount}` : ''}
                </button>
              </MobileSelectionBar>
            )}

            {!loading && loadError && displayItems.length > 0 && (
              <div className="rounded-inner bg-destructive/10 p-4 text-sm text-destructive shadow-[0_18px_54px_rgba(239,68,68,0.10)]">
                <p className="font-semibold">Requests could not refresh</p>
                <p className="mt-1 text-xs text-destructive/75">Showing the last loaded requests. Try again.</p>
                <button
                  type="button"
                  onClick={() => onRetry?.()}
                  className="mt-3 h-9 rounded-pill bg-destructive/10 px-4 text-xs font-semibold transition-all hover:bg-destructive/15 active:scale-[0.96]"
                >
                  Retry
                </button>
              </div>
            )}

            {showSkeleton ? <SkeletonGroupPanel rows={6} /> : groupedList}

            <div ref={observerTarget} className="flex min-h-[64px] items-center justify-center">
              {isFetching && !showSkeleton && hasMore && displayItems.length > 0 && <MobileListLoadingMore />}
              {!loading && !isFetching && hasMore && (
                <MobileListLoadMore armed={armed} onRequest={requestLoad} labelTone="plain" />
              )}
              {!loading && !hasMore && displayItems.length > 6 && (
                <MobileListEnd label="End of requests" />
              )}
            </div>

            {displayItems.length === 0 && !loading && loadError && (
              <MobileListEmpty
                icon={AlertCircle}
                label="Requests did not load"
                hint="Something went wrong loading requests."
                onRecover={onRetry}
                recoverLabel="Retry"
                labelTone="plain"
              />
            )}

            {displayItems.length === 0 && !loading && !loadError && (
              <MobileListEmpty
                icon={ClipboardCheck}
                label="No requests found"
                reason={filters?.search ? 'search' : hasMobileRequestFilters(filters) ? 'filtered' : kpiEmptyCause ? 'filtered' : 'empty'}
                hint={filters?.search ? "Search by request ID, facility, responder, or service." : kpiEmptyCause ? `No requests in the ${kpiEmptyLabel} scope.` : hasMobileRequestFilters(filters) ? undefined : 'New requests will appear here.'}
                onRecover={
                  filters?.search
                    ? () => setFilters?.((previous) => ({ ...previous, search: '' }))
                    : hasMobileRequestFilters(filters)
                      ? () => onOpenFilters?.()
                      : kpiEmptyCause
                        ? () => setKpiFilter?.('all')
                        : undefined
                }
                recoverLabel={filters?.search ? 'Clear Search' : hasMobileRequestFilters(filters) ? 'Adjust Filters' : kpiEmptyCause ? 'Show all requests' : undefined}
                labelTone="plain"
              />
            )}
          </div>
        </section>
      </div>
    </>
  );
};

export const MobileRequestRow = ({
  request,
  groupDay,
  onOpen,
  selectable,
  selected,
  selectionMode,
  onToggleSelect,
  onLongPress,
  current = false,
  inlineDetail = false,
  dataAttr = "data-mobile-request-row",
}) => {
  const projection = buildEmergencyRenderProjection(request);
  const lifecycle = buildEmergencyLifecyclePresentation(request);
  const name = projection.patientDisplay.name;
  const avatarClass = getMobileRequestAvatarClass(request);
  const TypeIcon = getMobileRequestTypeIcon(request);
  const method = projection.paymentDisplay.method;
  const cash = isCashPaymentMethod(method);
  const paymentIdentity = cash ? requestIdentity.cashMethod : method === 'card' ? requestIdentity.cardMethod : method === 'wallet' ? requestIdentity.walletMethod : null;
  const PaymentIcon = paymentIdentity?.icon;
  const paymentLabel = cash ? (isUnsettledCashRequest(request) ? 'Cash · unsettled' : 'Cash') : method === 'card' ? 'Card' : method === 'wallet' ? 'Wallet' : null;
  const activityTimestamp = getRequestActivityTimestamp(request);
  const stamp = formatRequestListTimestamp(activityTimestamp);
  const StatusIcon = requestStatusMarker(lifecycle.status.key);
  const time = formatRequestDayTime(activityTimestamp);
  const accessibleTime = activityTimestamp && Number.isFinite(new Date(activityTimestamp).getTime()) ? new Date(activityTimestamp).toLocaleString() : time;
  const hideDay = (groupDay==='Today' || groupDay==='Yesterday') && stamp.day===groupDay;
  const reportedUrgency = !lifecycle.status.terminal && projection.reportedIncidentDisplay.triageUrgency;

  return (
    <MobileListRow
      item={request}
      roomy
      dataAttr={dataAttr}
      layoutMotion={false}
      current={current}
      inlineDetail={inlineDetail}
      onOpen={() => onOpen(request)}
      ariaLabel={`Open ${name}, ${lifecycle.status.label}, ${accessibleTime}; ${getMobileRequestServiceLabel(request)}, ${projection.facilityDisplay.name}${reportedUrgency ? `, reported ${reportedUrgency}` : ""}${paymentLabel ? `, ${paymentLabel}` : ''}`}
      orbClass={avatarClass}
      icon={getSpatialIcon(TypeIcon)}
      iconSize={38}
      spatialIdentity={!projection.patientDisplay.avatar}
      avatarUrl={projection.patientDisplay.avatar}
      avatarInitials={projection.patientDisplay.avatar ? projection.patientDisplay.initials : undefined}
      title={name}
      titleClassName="!text-sm"
      fadeOverflow
      meta={<span data-request-timestamp title={time}>{!hideDay && <><span data-request-day>{stamp.day}</span>, </>}<span data-request-time>{stamp.time}</span></span>}
      metaTitle={time}
      compactTrailing
      trailing={<>
        {PaymentIcon && <PaymentIcon data-request-payment={cash?'cash':method} aria-hidden="true" className={`h-8 w-8 shrink-0 max-[359px]:h-7 max-[359px]:w-7 ${cash ? 'text-emerald-600 dark:text-emerald-500' : 'text-muted-foreground'}`} />}
      </>}
      orbMarker={{status:lifecycle.status.key,label:lifecycle.status.label,className:`bg-inherit ${requestScanMarkerTone(lifecycle.status.key)}`,icon:<StatusIcon size={11} strokeWidth={2.7}/>}}
      selectable={selectable}
      selected={selected}
      selectionMode={selectionMode}
      onToggleSelect={onToggleSelect}
      onLongPress={onLongPress}
    />
  );
};
