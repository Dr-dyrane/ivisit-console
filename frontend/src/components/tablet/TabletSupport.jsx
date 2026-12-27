import { MobileHeading } from '../mobile/canon';
import { SignalEyebrow } from '../console/SignalPanel';
import React, { useMemo } from 'react';
import { Headphones, Trash2, CheckCircle } from 'lucide-react';
import { BulkActionBar } from '../common/BulkActionBar';
import {
  getSupportPriorityMeta,
  getSupportSignal, SUPPORT_KPI_COLORS, SUPPORT_TONE_CLASS,
  getSupportStateCount,
  getSupportStatusMeta,
  hasActiveSupportFilters,
  PINNED_SUPPORT_KPI_IDS,
  SUPPORT_KPI_IMPORTANCE,
  SUPPORT_KPI_OPTIONS,
} from '../pages/support/supportTicketsModel';
import { formatRelativeTime } from '../../utils/activityUtils';
import { categoryLabel } from '../../utils/recordCategoryLabels';
import { TabletCollectionPage } from './TabletCollectionPage';
import { Button } from '../ui/button';
import { TabletPaginationFooter } from './TabletCollectionControls';

export const TabletSupport = ({
  tickets = [],
  stats,
  loading = false,
  isFetching = false,
  errorMessage,
  convergenceMessage,
  filters = {},
  kpiFilter = 'all',
  setKpiFilter,
  focusedTicket,
  onFocus,
  onView,
  onRefresh,
  onRetry,
  onSearchCommit,
  createAction,
  onOpenFilters,
  onViewAnalytics,
  filterSheetOpen = false,
  selectable = false,
  selectedIds = [],
  allSelected = false,
  someSelected = false,
  onToggleSelect,
  onSelectClick,
  onSelectAll,
  pagination,
  detail,
}) => {
  const kpis = useMemo(() => SUPPORT_KPI_OPTIONS.map((option) => ({
    ...option,
    color: SUPPORT_KPI_COLORS[option.id],
    value: getSupportStateCount({ id: option.id, stats, tickets }),
  })), [stats, tickets]);

  const records = useMemo(() => tickets.map((ticket) => {
    const status = getSupportStatusMeta(ticket.status);
    const priority = getSupportPriorityMeta(ticket.priority);

    return {
      id: ticket.id,
      source: ticket,
      title: ticket.subject || 'Untitled request',
      subtitle: formatRelativeTime(ticket.updated_at || ticket.created_at),
      trailing: ['high','urgent'].includes(ticket.priority) ? priority.label : categoryLabel(ticket.category),
      statusLabel: status.label,
      statusClass: status.tone,
      icon: ['resolved','closed'].includes(ticket.status) ? CheckCircle : Headphones,
      iconClass: status.tone,
    };
  }), [tickets]);

  const lead=getSupportSignal({stats:stats, tickets:tickets,kpiFilter,loadError:errorMessage,hasAny:tickets.length>0});
  const totalCount = Number(pagination?.totalCount);
  const hasFilter = hasActiveSupportFilters(filters, kpiFilter);

  return (
    <TabletCollectionPage
      compactIdentity canvas kpiWrap={false}
      headingSlot={<MobileHeading title={loading?"Loading…":lead.headline} prominent hideSummary leading={<SignalEyebrow quiet label={lead.label} icon={lead.icon} className={`inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-xs font-semibold ${SUPPORT_TONE_CLASS[lead.tone]}`}/>}/>}
      entityLabel="requests"
      statsLabel="Support statistics"
      groupRecords={{ getDate: record => record.source.updated_at || record.source.created_at, getStatus: record => record.statusLabel }}
      detail={detail}
      records={records}
      kpis={kpis}
      activeKpi={kpiFilter}
      onKpiChange={setKpiFilter}
      kpiPinnedIds={PINNED_SUPPORT_KPI_IDS}
      kpiImportance={SUPPORT_KPI_IMPORTANCE}
      loading={loading}
      isFetching={isFetching}
      error={errorMessage}
      onRetry={onRetry}
      onRefresh={onRefresh}
      searchValue={filters.search || ''}
      onSearchCommit={onSearchCommit}
      searchPlaceholder="Search requests, messages, or category..."
      scopeControl={createAction}
      onOpenFilters={onOpenFilters}
      filtersActive={hasFilter}
      filterSheetOpen={filterSheetOpen}
      onOpenAnalytics={onViewAnalytics}
      focusedId={focusedTicket?.id}
      onFocus={onFocus}
      onOpen={onView}
      selectable={selectable}
      selectedIds={selectedIds}
      onToggleSelect={onToggleSelect}
      onSelectClick={onSelectClick}
      onSelectAll={onSelectAll}
      scrollResetKey={pagination?.currentPage}
      allSelected={allSelected}
      someSelected={someSelected}
      emptyTitle={hasFilter ? 'No matching requests' : 'No support requests'}
      emptyBody={hasFilter
        ? 'Change the current filters or search again.'
        : 'Support requests in this scope will appear here.'}
      countLabel={`${Number.isFinite(totalCount) ? totalCount : tickets.length} requests`}
      toolbarSlot={convergenceMessage ? (
        <p className="truncate text-xs font-medium text-amber-700 dark:text-amber-200">
          {convergenceMessage}
        </p>
      ) : null}
      footer={pagination?.totalPages > 1
        ? <TabletPaginationFooter pagination={pagination} loading={loading || isFetching} />
        : null}
    />
  );
};

export const TabletSupportBulkActions = ({
  selectable,
  selectedIds = [],
  onClear,
  canManage,
  onDelete,
  deletePending = false,
}) => {
  if (!selectable) return null;

  return (
    <BulkActionBar selectedCount={selectedIds.length} onClear={onClear}>
      {canManage && (
        <Button
          type="button"
          variant="ghost"
          size="icon"
          onClick={onDelete}
          disabled={selectedIds.length === 0 || deletePending}
          aria-busy={deletePending}
          className="h-11 w-11 rounded-pill bg-destructive/15 text-destructive transition-all hover:bg-destructive hover:text-destructive-foreground active:scale-[0.96] disabled:opacity-40"
          title="Delete selected"
          aria-label={`Delete ${selectedIds.length} selected ticket${selectedIds.length === 1 ? '' : 's'}`}
        >
          <Trash2 className="h-5 w-5" />
        </Button>
      )}
    </BulkActionBar>
  );
};

export default TabletSupport;
