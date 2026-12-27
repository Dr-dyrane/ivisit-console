import React from 'react';
import { Building2, ChartNoAxesCombined, ChevronRight, FileCheck, Shield } from 'lucide-react';
import { WorkspaceStage } from '../../console/WorkspaceStage';
import { SignalPanel } from '../../console/SignalPanel';
import { buildMobileVerificationSummary } from '../../mobile/verification/mobileVerificationModel';
import { MobileKPIStrip } from '../../mobile/MobileKPIStrip';
import { GROUP_PANEL_FLAT, Hairline } from '../../mobile/canon/GroupedList';
import { TableTimestamp } from '../../console/TableTimestamp';
import { ActivitySheet, ListRowShell, SheetToolbar } from '../../console/ActivitySheet';
import {
  EmptyState,
  LoadErrorState,
  SkeletonRows,
  StatusPill,
} from '../../console/primitives';
import { Button } from '../../ui/button';
import { Checkbox } from '../../ui/checkbox';
import { Avatar, AvatarFallback, AvatarImage } from '../../ui/avatar';
import { getAvatarFallback } from '../../../lib/avatarUtils';
import {
  getApprovalIcon,
  getApprovalLabel,
  getApprovalToneClass,
} from '../../../constants/verificationStatus';
import {
  getApprovalProjection,
  getFacilityInitials,
} from './verificationQueueModel';
import {
  APPROVAL_GRID_COLS,
  APPROVAL_GRID_COLS_SELECT,
  APPROVAL_TONE_CLASS,
  getApprovalSignal,
  getProviderTypeIcon,
} from './approvalPresentation';
import { ApprovalDetailRail } from './ApprovalDetailRail';

const ApprovalQueueToggle = ({ queueType, setQueueType, providerQueueAvailable }) => {
  const tabClass = (value) => `rounded-pill px-4 py-1.5 text-sm font-semibold transition-all active:scale-[0.96] ${
    queueType === value
      ? 'bg-card text-foreground shadow-e2 dark:bg-white/[0.10]'
      : 'text-muted-foreground hover:text-foreground'
  }`;

  return (
    <div className="flex w-fit items-center gap-1 rounded-pill bg-muted/30 p-1" role="tablist" aria-label="Approval queue">
      {providerQueueAvailable && <button
        type="button"
        role="tab"
        aria-selected={queueType === 'providers'}
        data-testid="approval-tab-providers"
        onClick={() => setQueueType('providers')}
        className={tabClass('providers')}
      >
        Providers
      </button>}
      <button
        type="button"
        role="tab"
        aria-selected={queueType === 'organizations'}
        data-testid="approval-tab-facilities"
        onClick={() => setQueueType('organizations')}
        className={tabClass('organizations')}
      >
        Facilities
      </button>
    </div>
  );
};

const ApprovalListHeader = ({
  queueType,
  selectable,
  allSelected,
  someSelected,
  onSelectAll,
  timeHeader,
}) => (
  <div className={`grid ${selectable ? APPROVAL_GRID_COLS_SELECT : APPROVAL_GRID_COLS} items-center gap-2 px-4 pb-3 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground`}>
    {selectable && (
      <Checkbox
        checked={someSelected ? 'indeterminate' : allSelected}
        onCheckedChange={onSelectAll}
        onClick={(event) => event.stopPropagation()}
        aria-label={allSelected ? 'Clear selection' : `Select all ${queueType === 'providers' ? 'providers' : 'facilities'}`}
        className="h-4 w-4"
      />
    )}
    <span>{queueType === 'providers' ? 'Applicant' : 'Facility'}</span>
    <span>Status</span>
    <span>{queueType === 'providers' ? 'Role' : 'Type'}</span>
    {timeHeader}
    <span className="justify-self-end text-right">Action</span>
  </div>
);

const ApprovalRow = ({
  item,
  queueType,
  selected,
  onFocus,
  onOpen,
  selectable = false,
  checked = false,
  onToggleSelect,
  onSelectClick,
}) => {
  const projection = getApprovalProjection(item, queueType);
  const toneClass = getApprovalToneClass(projection.statusKey);
  const StatusIcon = getApprovalIcon(projection.statusKey);
  const statusLabel = getApprovalLabel(projection.statusKey);
  const MetaIcon = projection.isProvider ? getProviderTypeIcon(projection.meta) : Building2;

  return (
    <ListRowShell grouped minHeight="min-h-[72px]"
      id={item.id}
      dataAttrName="data-approval-row"
      gridCols={selectable ? APPROVAL_GRID_COLS_SELECT : APPROVAL_GRID_COLS}
      selected={selected}
      onFocus={onFocus}
      onOpen={() => onOpen(item)}
    >
      {selectable && (
        <Checkbox
          checked={checked}
          onCheckedChange={(value) => onToggleSelect?.(item.id, value)}
          onClick={(event) => {
            onSelectClick?.(event);
            event.stopPropagation();
          }}
          aria-label={checked ? `Deselect ${projection.primary}` : `Select ${projection.primary}`}
          className="h-4 w-4"
        />
      )}

      <div className="flex min-w-0 items-center gap-3">
        {projection.isProvider ? (
          <Avatar className="h-11 w-11 shrink-0 rounded-pill shadow-sm">
            <AvatarImage src={projection.avatarUrl || undefined} />
            <AvatarFallback className="rounded-pill bg-amber-500/10 text-sm font-semibold text-amber-700 dark:text-amber-200">
              {getAvatarFallback(item)}
            </AvatarFallback>
          </Avatar>
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill bg-sky-500/10 text-sm font-semibold text-sky-700 dark:text-sky-200">
            {getFacilityInitials(projection.primary)}
          </span>
        )}
        <div className="min-w-0">
          <div className="truncate text-sm font-semibold text-foreground" title={projection.primary}>{projection.primary}</div>
          {projection.listSecondary && <div className="truncate text-xs text-muted-foreground" title={projection.listSecondary}>{projection.listSecondary}</div>}
        </div>
      </div>

      <div className="min-w-0">
        <StatusPill label={statusLabel} icon={StatusIcon} className={toneClass} compact />
      </div>

      <div className="flex min-w-0 items-center gap-2">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-button bg-background/45 text-muted-foreground">
          <MetaIcon className="h-4 w-4" />
        </span>
        <span className="truncate text-sm font-medium capitalize" title={projection.meta}>{projection.meta}</span>
      </div>

      <TableTimestamp value={projection.applied} prefix="approval"/>

      <Button
        variant="ghost"
        size="sm"
        onClick={(event) => {
          event.stopPropagation();
          onOpen(item);
        }}
        className="justify-self-end h-8 w-8 rounded-pill p-0 text-muted-foreground transition-all duration-200 hover:bg-foreground/10 hover:text-foreground active:scale-95"
        aria-label={`Review application for ${projection.primary}`}
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true"/>
      </Button>
    </ListRowShell>
  );
};

export const ApprovalsDesktopWorkspace = ({
  retirementEntry = null,
  queueType,
  setQueueType,
  providerQueueAvailable = true,
  items,
  activeStats,
  loading,
  isFetching,
  loadError,
  canReview,
  canApprove,
  actionLoading,
  focusedItem,
  setFocusedId,
  filters,
  setStatusFilter,
  setSearchFilter,
  hasFilter,
  emptyState,
  filterSheetOpen,
  openFilters,
  onViewAnalytics,
  analyticsOpen,
  onRetry,
  pagination,
  selectable,
  selectedIds,
  allSelected,
  someSelected,
  onToggleSelect,
  onSelectClick,
  onSelectAll,
  onOpenRecord,
  onApprove,
  onReject,
  moduleRailItems,
  routingPath,
  onRailNavigate,
  listScrollRef,
  onListKeyDown,
  timeHeader,
}) => {
  const failedEmpty = Boolean(loadError) && items.length === 0;
  const hasAny = items.length > 0;
  const activeId = filters.status || 'pending';
  const signal = getApprovalSignal({ queueType, activeStats, activeId, loadError, hasAny });
  const noun = queueType === 'providers' ? 'providers' : 'facilities';
  const {kpis} = buildMobileVerificationSummary({queueType, stats: activeStats, orgStats: {...activeStats, verified:activeStats.approved}, filters});


  return (
    <WorkspaceStage
      moduleRailItems={moduleRailItems}
      activePath="/verification"
      routingPath={routingPath}
      onRailNavigate={onRailNavigate}
      rail={(
        <ApprovalDetailRail
          item={focusedItem}
          queueType={queueType}
          canApprove={canApprove}
          actionLoading={actionLoading}
          loading={loading}
          hasFilter={hasFilter}
          onOpen={onOpenRecord}
          onApprove={onApprove}
          onReject={onReject}
        />
      )}
    >
      <SignalPanel signal={{...signal, subhead: null}} loading={loading} toneClassMap={APPROVAL_TONE_CLASS} compact prominent
        onSignalActivate={failedEmpty ? onRetry : activeId !== 'all' ? () => setStatusFilter('all') : undefined}
        signalActionLabel={failedEmpty ? 'Retry approvals' : 'Show all approvals'}>
        <MobileKPIStrip kpis={kpis}
          activeKpi={activeId} onKpiClick={setStatusFilter} loading={loading} animateOnMount={false} wrap={false} dataAttr="data-approval-kpi"/>
      </SignalPanel>

      {providerQueueAvailable && <ApprovalQueueToggle queueType={queueType} setQueueType={setQueueType} providerQueueAvailable={providerQueueAvailable} />}
      {retirementEntry}
      <ActivitySheet canvas hideCountWhenSinglePage
        loading={loading}
        isFetching={isFetching}
        failedEmpty={failedEmpty}
        pagination={pagination}
        itemNoun={noun}
        toolbar={(
          <SheetToolbar canvas
            searchValue={filters.search}
            onSearchCommit={setSearchFilter}
            searchPlaceholder={queueType === 'providers' ? 'Search applicants...' : 'Search facilities...'}
            searchTestId="approvals-sheet-search"
            onRefresh={onRetry}
            refreshing={isFetching}
            refreshNoun={noun}
            primarySlot={<Button variant="ghost" onClick={onViewAnalytics} aria-label="Approval stats" aria-haspopup="dialog" aria-expanded={analyticsOpen} className="h-11 gap-2 rounded-pill surface-control px-3 text-xs font-medium"><ChartNoAxesCombined className="h-4 w-4"/>Stats</Button>}
            onOpenFilters={openFilters}
            filterSheetOpen={filterSheetOpen}
            filtersActive={hasFilter}
          />
        )}
      >
        <div
          ref={listScrollRef}
          role="list"
          tabIndex={0}
          onKeyDown={onListKeyDown}
          aria-label={`${queueType === 'providers' ? 'Provider' : 'Facility'} approvals list`}
          style={{ outline: 'none' }}
          className="mt-3 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar"
        >
          <div data-desktop-approval-group className={GROUP_PANEL_FLAT}>
          <ApprovalListHeader
            queueType={queueType}
            selectable={selectable}
            allSelected={allSelected}
            someSelected={someSelected}
            onSelectAll={onSelectAll}
            timeHeader={timeHeader}
          />

          {loading && <SkeletonRows />}

          {!loading && !canReview && (
            <EmptyState icon={Shield} heading="Access restricted" body="This role cannot open Approvals." />
          )}

          {!loading && canReview && loadError && items.length === 0 && (
            <LoadErrorState title="Approvals did not load" message={loadError} onRetry={onRetry} />
          )}

          {!loading && canReview && !loadError && items.length === 0 && (
            <EmptyState icon={FileCheck} heading={emptyState.heading} body={emptyState.body}>
              {hasFilter && (
                <Button
                  variant="ghost"
                  onClick={() => setStatusFilter('all')}
                  className="rounded-pill bg-muted/30 px-5 font-semibold transition-all hover:bg-foreground/10 hover:text-foreground active:scale-95"
                >
                  Show all {noun}
                </Button>
              )}
            </EmptyState>
          )}

          {!loading && canReview && items.length > 0 && items.map((item, index) => (
            <React.Fragment key={item.id}>{index > 0 && <Hairline inset={0}/>}
            <ApprovalRow
              key={item.id}
              item={item}
              queueType={queueType}
              selected={focusedItem?.id === item.id}
              onFocus={() => setFocusedId(item.id)}
              onOpen={onOpenRecord}
              selectable={selectable}
              checked={selectedIds.includes(item.id)}
              onToggleSelect={onToggleSelect}
              onSelectClick={onSelectClick}
            />
            </React.Fragment>
          ))}
          </div>
        </div>
      </ActivitySheet>
    </WorkspaceStage>
  );
};
