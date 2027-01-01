import {SpatialRecordGlyph} from '../../console/SpatialRecordGlyph';
import React, { useEffect, useRef } from 'react';
import { AlertCircle, BarChart3, ChevronRight, ClipboardCheck } from 'lucide-react';
import { Button } from '../../ui/button';
import { FadingText } from '../../ui/FadingText';
import { Avatar, AvatarImage, AvatarFallback } from '../../ui/avatar';
import { Checkbox } from '../../ui/checkbox';
import { ActivitySheet, SheetToolbar, SortableColumnHeader, ListRowShell } from '../../console/ActivitySheet';
import { TableTimestamp } from '../../console/TableTimestamp';
import { GROUP_PANEL_PAGE_CANVAS } from '../../mobile/canon/GroupedList';
import { EmptyState, SkeletonRows, StatusPill } from '../../console/primitives';
import { useScrollEdgeFade } from '../../../hooks/useScrollEdgeFade';
import { useListKeyboardNav, useScrollResetOnPage } from '../../../hooks/useListKeyboardNav';
import { requestIdentity, requestStatusMarker, requestScanMarkerTone } from '../../../constants/recordIdentity';
import { isCashPaymentMethod } from '../../../utils/emergencyRequestMapper';
import { getMobileRequestAvatarClass, getMobileRequestTypeIcon } from '../../mobile/requests/mobileEmergencyModel';
import { buildEmergencyLifecyclePresentation } from './emergencyLifecyclePresentation';
import { formatRequestDayTime, getRequestActivityTimestamp, isUnsettledCashRequest } from '../../../utils/requestDisplay';
import {
  getRequestProjection,
  getRequestServiceLabel,
  hasActiveRequestFilters,
  REQUEST_EMPTY_HEADINGS,
} from './requestPageModel';

import { revealRequestRow } from './revealRequestRow';

// Status is a real desktop table column, not a new field or command. Keep the
// compact patient scan, payment glyph, sortable activity and detail affordance.
const REQUEST_GRID_COLS = 'grid-cols-[minmax(0,1.8fr)_minmax(140px,1fr)_40px_88px_32px]';
const REQUEST_GRID_COLS_SELECT = 'grid-cols-[20px_minmax(0,1.8fr)_minmax(140px,1fr)_40px_88px_32px]';

export const RequestsDesktopList = ({
  requests,
  followedOutsidePageId,
  loading,
  isFetching,
  filters,
  setFilters,
  kpiFilter,
  setKpiFilter,
  focusedRequest,
  setFocusedRequestId,
  onView,
  onViewAnalytics,
  pagination,
  openFilters,
  filterSheetOpen,
  filterTriggerState,
  loadError,
  onRetry,
  selectable,
  selectedIds,
  onToggleSelect,
  onSelectClick,
  onSelectAll,
  sortConfig,
  onSort,
  renderDirectoryControls,
}) => {
  const hasFilter = hasActiveRequestFilters(filters);
  const failedEmpty = Boolean(loadError) && requests.length === 0;
  const selectableRows = requests.filter(row=>row.id!==followedOutsidePageId);
  const allSelected = selectable && selectableRows.length > 0
    && selectableRows.every((row) => selectedIds.includes(row.id));
  const someSelected = selectable && !allSelected && selectedIds.length > 0;
  const listScrollRef = useRef(null);
  const focusedRowIndex = requests.findIndex(request => request.id === focusedRequest?.id);
  const focusedActivity = getRequestActivityTimestamp(focusedRequest);

  useScrollResetOnPage(listScrollRef, pagination.accumulates ? pagination.scopeRevision : pagination.currentPage);
  useScrollEdgeFade(listScrollRef);
  useEffect(()=>{
    const frame=requestAnimationFrame(()=>revealRequestRow(focusedRequest?.id,'data-request-row',listScrollRef.current));
    return()=>cancelAnimationFrame(frame);
  },[focusedRequest?.id,focusedRowIndex,focusedActivity,pagination.currentPage,loading]);
  const handleListKeyDown = useListKeyboardNav({
    items: requests,
    focusedItem: focusedRequest,
    setFocusedId: setFocusedRequestId,
    onOpen: onView,
    scrollRef: listScrollRef,
    rowAttr: 'data-request-row',
  });

  const toolbar = (
        <SheetToolbar canvas
          searchValue={filters.search}
          onSearchCommit={(value) => setFilters((previous) => ({ ...previous, search: value }))}
          searchPlaceholder="Search ID, facility, responder or service"
          searchTestId="requests-sheet-search"
          onRefresh={onRetry}
          refreshing={isFetching}
          refreshNoun="requests"
          onOpenFilters={openFilters}
          filterSheetOpen={filterSheetOpen}
          filtersActive={hasFilter}
          primarySlot={onViewAnalytics && <Button variant="ghost" onClick={onViewAnalytics} aria-label="Request statistics" className="h-11 gap-2 rounded-pill surface-control px-3 text-xs font-medium"><BarChart3 className="h-4 w-4"/>Stats</Button>}
        />
  );
  return (
    <>
      {renderDirectoryControls?.(toolbar)}
    <ActivitySheet canvas
      loading={loading}
      isFetching={isFetching}
      failedEmpty={failedEmpty}
      pagination={pagination}
      itemNoun="requests" hideCountWhenSinglePage
      toolbar={renderDirectoryControls ? undefined : toolbar}
    >
      <div
        ref={listScrollRef}
        data-scroll-edge-fade
        role="region"
        tabIndex={0}
        onKeyDown={handleListKeyDown}
        aria-label="Requests list"
        style={{ outline: 'none' }}
        className="mt-3 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar"
      >
        <div className={GROUP_PANEL_PAGE_CANVAS}>
        <RequestListHeader
          selectable={selectable}
          allSelected={allSelected}
          someSelected={someSelected}
          onSelectAll={onSelectAll}
          sortConfig={sortConfig}
          onSort={onSort}
        />

        {loading && <SkeletonRows />}
        {!loading && loadError && requests.length === 0 && (
          <RequestLoadErrorState message={loadError} onRetry={onRetry} />
        )}
        {!loading && loadError && requests.length > 0 && (
          <RequestLoadNotice message={loadError} onRetry={onRetry} />
        )}
        {!loading && !loadError && requests.length === 0 && Number(pagination.totalCount) === 0 && (
          <EmptyState
            icon={ClipboardCheck}
            heading={hasFilter ? 'No matching requests' : (REQUEST_EMPTY_HEADINGS[kpiFilter] || 'No requests yet')}
            body={filters.search ? 'Search by request ID, facility, responder, or service.' : hasFilter ? 'Change filters or search again.' : 'New requests will appear here.'}
          >
            {hasFilter && (
              <Button
                variant="ghost"
                onClick={openFilters}
                data-state={filterTriggerState}
                className="rounded-pill bg-muted/30 px-5 font-semibold transition-all hover:bg-foreground/10 hover:text-foreground active:scale-95"
                aria-haspopup="dialog"
                aria-expanded={filterSheetOpen}
              >
                Change filters
              </Button>
            )}
            {!hasFilter && kpiFilter && kpiFilter !== 'all' && (
              <Button
                variant="ghost"
                onClick={() => setKpiFilter('all')}
                className="rounded-pill bg-muted/30 px-5 font-semibold transition-all hover:bg-foreground/10 hover:text-foreground active:scale-95"
              >
                Show all requests
              </Button>
            )}
          </EmptyState>
        )}
        {!loading && requests.length > 0 && requests.map((request, index) => (
          <React.Fragment key={request.id}>
          {index > 0 && <div data-canon-hairline aria-hidden="true" className={`h-px bg-[hsl(var(--muted-foreground)/0.08)] ${selectable ? 'ml-[92px]' : 'ml-[64px]'}`}/>}
          {request.id===followedOutsidePageId && <p className="px-4 pt-2 text-xs text-muted-foreground">Selected request · outside this page</p>}
          <RequestRow
            request={request}
            selected={focusedRequest?.id === request.id}
            onFocus={() => setFocusedRequestId(request.id)}
            onView={onView}
            selectionColumn={selectable}
            selectable={selectable && request.id!==followedOutsidePageId}
            checked={selectedIds.includes(request.id)}
            onToggleSelect={onToggleSelect}
            onSelectClick={onSelectClick}
          />
          </React.Fragment>
        ))}
        </div>
      </div>
    </ActivitySheet>
    </>
  );
};

const RequestLoadErrorState = ({ message, onRetry }) => (
  <div className="flex min-h-[360px] flex-col items-center justify-center rounded-card bg-destructive/10 p-10 text-center shadow-e2">
    <AlertCircle className="mb-4 h-12 w-12 text-destructive/75" />
    <h3 className="text-xl font-semibold">Requests did not load</h3>
    <p className="mt-2 max-w-md text-sm text-muted-foreground">
      {message || 'Try again to refresh this list.'}
    </p>
    <Button
      type="button"
      variant="ghost"
      onClick={onRetry}
      className="mt-5 rounded-pill bg-destructive/10 px-5 font-semibold text-destructive transition-all hover:bg-destructive/15 active:scale-95"
    >
      Retry
    </Button>
  </div>
);

const RequestLoadNotice = ({ message, onRetry }) => (
  <div className="mb-3 flex flex-col gap-3 rounded-inner bg-destructive/10 p-4 text-sm text-destructive shadow-e2 sm:flex-row sm:items-center sm:justify-between">
    <span className="font-medium">{message || 'Requests could not refresh.'}</span>
    <Button
      type="button"
      variant="ghost"
      onClick={onRetry}
      className="h-9 rounded-pill bg-destructive/10 px-4 text-xs font-semibold text-destructive hover:bg-destructive/15"
    >
      Retry
    </Button>
  </div>
);

const RequestListHeader = ({ selectable, allSelected, someSelected, onSelectAll, sortConfig, onSort }) => (
  <div className={`grid ${selectable ? REQUEST_GRID_COLS_SELECT : REQUEST_GRID_COLS} items-center gap-2 px-4 pb-3 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground`}>
    {selectable && (
      <Checkbox
        checked={someSelected ? 'indeterminate' : allSelected}
        onCheckedChange={onSelectAll}
        onClick={(event) => event.stopPropagation()}
        aria-label={allSelected ? 'Clear selection' : 'Select all requests'}
        className="h-4 w-4"
      />
    )}
    <span className="pl-12">Patient</span>
    <span data-request-status-header>Status</span>
    <span><span className="sr-only">Payment</span></span>
    <SortableColumnHeader label="Activity" className="ml-auto" sortKey="updated_at" sortConfig={sortConfig} onSort={onSort} />
    <span><span className="sr-only">Action</span></span>
  </div>
);

const RequestRow = ({
  request,
  selected,
  onFocus,
  onView,
  selectable = false,
  selectionColumn = selectable,
  checked = false,
  onToggleSelect,
  onSelectClick,
}) => {
  const projection = getRequestProjection(request);
  const lifecycle = buildEmergencyLifecyclePresentation(request);
  const ServiceIcon = getMobileRequestTypeIcon(request);
  const StatusIcon = requestStatusMarker(lifecycle.status.key);
  const patientName = projection.patientDisplay.name;
  const facilityName = projection.facilityDisplay.name;
  const serviceLabel = getRequestServiceLabel(request);
  const rowAvatarClass = getMobileRequestAvatarClass(request);
  const method = projection.paymentDisplay.method;
  const cash = isCashPaymentMethod(method);
  const paymentIdentity = cash ? requestIdentity.cashMethod : method === 'card' ? requestIdentity.cardMethod : method === 'wallet' ? requestIdentity.walletMethod : null;
  const PaymentIcon = paymentIdentity?.icon;
  const paymentLabel = cash ? (isUnsettledCashRequest(request) ? 'Cash · unsettled' : 'Cash') : method === 'card' ? 'Card' : method === 'wallet' ? 'Wallet' : null;
  const time = formatRequestDayTime(getRequestActivityTimestamp(request));
  const reportedUrgency = !lifecycle.status.terminal && projection.reportedIncidentDisplay.triageUrgency;

  return (
    <ListRowShell grouped id={request.id} dataAttrName="data-request-row"
      gridCols={selectionColumn ? REQUEST_GRID_COLS_SELECT : REQUEST_GRID_COLS}
      selected={selected} onFocus={onFocus} onOpen={() => onView(request)}
      ariaLabel={`${selected ? 'Selected' : 'Open'} ${patientName}, ${lifecycle.status.label}, ${serviceLabel}, ${facilityName}, ${time}${reportedUrgency ? `, reported ${reportedUrgency}` : ""}${paymentLabel ? ', '+paymentLabel : ''}`}
    >
      {selectable ? (
        <Checkbox
          checked={checked}
          onCheckedChange={(value) => onToggleSelect?.(request.id, value)}
          onClick={(event) => {
            onSelectClick?.(event);
            event.stopPropagation();
          }}
          aria-label={checked ? `Deselect request from ${patientName}` : `Select request from ${patientName}`}
          className="h-4 w-4"
        />
      ) : selectionColumn ? <span aria-hidden="true" /> : null}
      <div className="flex min-w-0 items-center gap-2">
        <div className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-pill ${projection.patientDisplay.avatar ? "identity-orb" : "spatial-identity"} ${rowAvatarClass}`} style={projection.patientDisplay.avatar ? undefined : {background:"transparent"}}>
          {projection.patientDisplay.avatar ? <Avatar className="h-full w-full" aria-hidden="true"><AvatarImage src={projection.patientDisplay.avatar} referrerPolicy="no-referrer"/><AvatarFallback>{projection.patientDisplay.initials}</AvatarFallback></Avatar> : <SpatialRecordGlyph kind="request" icon={ServiceIcon} size={38}/>}
          <span data-orb-status={lifecycle.status.key} aria-hidden="true" className={`absolute -bottom-px -right-px flex h-[17px] w-[17px] items-center justify-center rounded-pill identity-orb-marker bg-inherit ${requestScanMarkerTone(lifecycle.status.key)}`}>
            <StatusIcon size={11} strokeWidth={2.7}/>
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <FadingText as="div" className="text-sm font-medium text-foreground" title={patientName}>{patientName}</FadingText>
          <FadingText as="div" className="text-xs text-muted-foreground" title={facilityName}>{facilityName}</FadingText>
          {!lifecycle.status.terminal && <span className="text-xs text-muted-foreground">{reportedUrgency ? "Reported "+reportedUrgency : "Urgency not reported"}</span>}
        </div>
      </div>

      {/* Same authorized row's lifecycle label/palette as the detail view. */}
      <span data-request-status-column={lifecycle.status.key} className="flex min-w-0 items-center">
        <StatusPill compact label={lifecycle.status.pill.label} className={lifecycle.status.pill.className} />
      </span>

      <div className="flex items-center justify-center" aria-label={paymentLabel || undefined}>
        {PaymentIcon && <PaymentIcon data-request-payment={cash?'cash':method} aria-hidden="true" className={`h-8 w-8 shrink-0 ${cash ? 'text-emerald-600 dark:text-emerald-500' : 'text-muted-foreground'}`}/>}
      </div>
      <TableTimestamp value={getRequestActivityTimestamp(request)} prefix="request" ariaHidden title={time}/>

      <Button
        variant="ghost"
        size="sm"
        aria-label={`Details for ${patientName}`}
        onClick={(event) => {
          event.stopPropagation();
          onView(request);
        }}
        className="justify-self-end h-8 w-8 rounded-pill px-0 text-muted-foreground hover:bg-foreground/10 hover:text-foreground active:scale-95"
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </ListRowShell>
  );
};
