import React from 'react';
import { Button } from '../../ui/button';
import { ActivitySheet, SheetToolbar } from '../../console/ActivitySheet';
import { MobileKPIStrip } from '../../mobile/MobileKPIStrip';
import { ChartNoAxesCombined } from 'lucide-react';
import { DirectoryDisclosure } from '../../console/DirectoryDisclosure';
import { WorkspaceStage } from '../../console/WorkspaceStage';
import { SupportDetailRail } from './SupportDetailRail';
import { SupportTicketList } from './SupportTicketList';
import {
  SUPPORT_KPI_OPTIONS,
  SUPPORT_KPI_COLORS,
  getSupportSignal,
  getSupportStateCount,
} from './supportTicketsModel';

export const SupportDesktopWorkspace = ({
  items,
  stats,
  loading,
  isFetching,
  loadError,
  convergenceMessage,
  isProviderOnly,
  createAction,
  canManage,
  canAssign,
  canEditTicket,
  assignPending,
  deletePending,
  focusedTicket,
  setFocused,
  filters,
  kpiFilter,
  setKpiFilter,
  setSearchFilter,
  hasFilter,
  filterSheetOpen,
  openFilters,
  openStats,
  onRetry,
  onClearFilters,
  pagination,
  sortConfig,
  onSort,
  selectable,
  selectedIds,
  allSelected,
  someSelected,
  onToggleSelect,
  onSelectClick,
  onSelectAll,
  onView,
  onEdit,
  onDelete,
  onAssign,
  faqs,
  activeActionFeedback,
  moduleRailItems,
  routingPath,
  onRailNavigate,
}) => {
  const failedEmpty = Boolean(loadError) && items.length === 0;
  const hasAny = items.length > 0;
  const signal = getSupportSignal({ stats, tickets: items, kpiFilter, isProviderOnly, loadError, hasAny });

  return (
    <WorkspaceStage
      moduleRailItems={moduleRailItems}
      activePath="/support-tickets"
      routingPath={routingPath}
      onRailNavigate={onRailNavigate}
      rail={(
        <SupportDetailRail
          ticket={focusedTicket}
          loading={loading}
          hasFilter={hasFilter}
          canEdit={focusedTicket ? canEditTicket(focusedTicket) : false}
          canManage={canManage}
          canAssign={canAssign}
          assignPending={assignPending}
          deletePending={deletePending}
          onView={onView}
          onEdit={onEdit}
          onDelete={onDelete}
          onAssign={onAssign}
          faqs={faqs}
        />
      )}
    >
      <DirectoryDisclosure addControl={createAction} className="px-3 shrink-0" headline={loading ? 'Loading support…' : signal.headline} lead={loading ? {label:'Loading',tone:'muted'} : signal} subhead="" hasFilter={hasFilter || Boolean(filters.search) || (kpiFilter && kpiFilter !== 'all')} findTitle="Find support tickets">
        <MobileKPIStrip kpis={SUPPORT_KPI_OPTIONS.map(option=>({...option,color:SUPPORT_KPI_COLORS[option.id],value:getSupportStateCount({id:option.id,stats,tickets:items})}))} activeKpi={kpiFilter||"all"} onKpiClick={setKpiFilter} loading={loading} animateOnMount={false} wrap={false}/>
          <SheetToolbar canvas
            searchValue={filters.search}
            onSearchCommit={setSearchFilter}
            searchPlaceholder="Search support by subject or message..."
            searchTestId="support-sheet-search"
            onRefresh={onRetry}
            refreshing={isFetching}
            refreshNoun="support"
            onOpenFilters={openFilters}
            filterSheetOpen={filterSheetOpen}
            filtersActive={hasFilter}
            primarySlot={openStats ? <Button variant="ghost" onClick={openStats} aria-label="Support stats" className="h-11 gap-2 rounded-pill surface-control px-3 text-xs font-medium"><ChartNoAxesCombined className="h-4 w-4"/>Stats</Button> : null}
          />
      </DirectoryDisclosure>

      <ActivitySheet canvas hideCountWhenSinglePage
        loading={loading}
        isFetching={isFetching}
        failedEmpty={failedEmpty}
        pagination={pagination}
        itemNoun="requests"
      >
        <SupportTicketList
          activeActionFeedback={activeActionFeedback}
          allSelected={allSelected}
          assignPending={assignPending}
          canAssign={canAssign}
          canEditTicket={canEditTicket}
          canManage={canManage}
          convergenceMessage={convergenceMessage}
          deletePending={deletePending}
          focusedTicket={focusedTicket}
          hasFilter={hasFilter}
          items={items}
          kpiFilter={kpiFilter}
          loadError={loadError}
          loading={loading}
          onAssign={onAssign}
          onClearFilters={onClearFilters}
          onDelete={onDelete}
          onEdit={onEdit}
          onRetry={onRetry}
          onSelectAll={onSelectAll}
          onSelectClick={onSelectClick}
          onSort={onSort}
          onToggleSelect={onToggleSelect}
          onView={onView}
          pagination={pagination}
          selectable={selectable}
          selectedIds={selectedIds}
          setFocused={setFocused}
          someSelected={someSelected}
          sortConfig={sortConfig}
        />
      </ActivitySheet>
    </WorkspaceStage>
  );
};
