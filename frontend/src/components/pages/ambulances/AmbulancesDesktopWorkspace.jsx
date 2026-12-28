import React, { useRef } from 'react';
import { Ambulance, Plus, ChartNoAxesCombined } from 'lucide-react';
import { Button } from '../../ui/button';
import { WorkspaceStage } from '../../console/WorkspaceStage';
import { DirectoryDisclosure } from '../../console/DirectoryDisclosure';
import { MobileKPIStrip } from '../../mobile/MobileKPIStrip';
import { getMobileFleetKpis, getMobileFleetTotals } from '../../mobile/ambulances/mobileAmbulancesModel';
import { GROUP_PANEL_FLAT, Hairline } from '../../mobile/canon/GroupedList';
import { ActivitySheet, SheetToolbar } from '../../console/ActivitySheet';
import {
  EmptyState,
  ErrorBanner,
  LoadErrorState,
  SkeletonRows,
} from '../../console/primitives';
import { useListKeyboardNav, useScrollResetOnPage } from '../../../hooks/useListKeyboardNav';
import { getFleetDirectorySignal } from './ambulancePageModel';
import {
  AMBULANCE_EMPTY_HEADINGS,
  resolveAmbulanceSignal,
} from './ambulancePresentation';
import { AmbulanceDetailRail } from './AmbulanceDetailRail';
import { AmbulanceListHeader, AmbulanceRow } from './AmbulanceList';

export const AmbulancesDesktopWorkspace = ({
  ambulances,
  loading,
  isFetching = false,
  stats, exactCount, onOpenAdd, onOpenStats, analyticsModalOpen,
  filters,
  setFilters,
  kpiFilter,
  setKpiFilter,
  focusedAmbulance,
  setFocused,
  isFocused,
  setKeyboardFocusedId,
  canManageFleet,
  onView,
  onEdit,
  onClearFilters,
  pagination,
  openFilters,
  filterSheetOpen,
  hasFilter,
  loadError,
  failedEmpty,
  onRetry,
  onRefresh,
  moduleRailItems,
  routingPath,
  onRailNavigate,
  sortConfig,
  onSort,
  activeActionFeedback,
  recordWorkflow, recordLocked=false, detailCollapsed=false,
  selectable = false,
  selectedIds = [],
  onToggleSelect,
  onSelectClick,
  onSelectAll,
  allSelected = false,
  someSelected = false,
}) => {
  const signal = resolveAmbulanceSignal(getFleetDirectorySignal({
    exactCount, filters,
    stats,
    ambulances,
    kpiFilter,
    loadError,
  }));
  const listScrollRef = useRef(null);
  useScrollResetOnPage(listScrollRef, pagination.currentPage);

  const handleListKeyDown = useListKeyboardNav({
    items: ambulances,
    focusedItem: focusedAmbulance,
    setFocusedId: setKeyboardFocusedId,
    onOpen: onView,
    scrollRef: listScrollRef,
    rowAttr: 'data-ambulance-row',
  });

  return (
    <WorkspaceStage
      moduleRailItems={moduleRailItems}
      activePath="/ambulances"
      routingPath={routingPath}
      onRailNavigate={onRailNavigate}
      directoryLocked={recordLocked}
      rail={detailCollapsed?null:recordWorkflow || (
        <AmbulanceDetailRail
          ambulance={focusedAmbulance}
          loading={loading}
          hasFilter={hasFilter}
          canEdit={canManageFleet}
          onView={onView}
          onEdit={onEdit}
          activeActionFeedback={activeActionFeedback}
        />
      )}
    >
      <div className="px-3 shrink-0">
        <DirectoryDisclosure headline={loading?'Loading fleet':signal.headline}
          lead={loading?{label:'Loading',tone:'muted'}:signal}
          hasFilter={hasFilter}
          onSignalActivate={loading?undefined:failedEmpty?onRetry:hasFilter||kpiFilter!=='all'?onClearFilters:undefined}
          actionLabel={failedEmpty?'Retry fleet':'Show all units'}>
        <MobileKPIStrip kpis={getMobileFleetKpis(getMobileFleetTotals(stats,ambulances))}
          activeKpi={kpiFilter} onKpiClick={setKpiFilter} loading={loading}
          animateOnMount={false} wrap={false} dataAttr="data-ambulance-state"/>
          <SheetToolbar canvas
            searchValue={filters.search}
            onSearchCommit={(value) => setFilters((current) => ({ ...current, search: value }))}
            searchPlaceholder="Search call sign, plate, vehicle..."
            searchTestId="ambulances-sheet-search"
            onRefresh={onRefresh}
            refreshing={isFetching}
            refreshNoun="ambulances"
            preFilterSlot={canManageFleet&&onOpenAdd?<Button variant="ghost" size="icon" aria-label="Add unit" title="Add unit" className="h-12 w-12 rounded-button bg-muted/30 text-muted-foreground shadow-sm hover:bg-foreground/10 hover:text-foreground active:scale-95" onClick={onOpenAdd}><Plus className="h-5 w-5"/></Button>:null}
            primarySlot={<Button variant="ghost" onClick={onOpenStats} aria-label="Fleet stats" aria-haspopup="dialog" aria-expanded={analyticsModalOpen} className="h-11 gap-2 rounded-pill surface-control px-3 text-xs font-medium"><ChartNoAxesCombined className="h-4 w-4"/>Stats</Button>}
            onOpenFilters={openFilters}
            filterSheetOpen={filterSheetOpen}
            filtersActive={hasFilter}
          />
        </DirectoryDisclosure>
      </div>

      <ActivitySheet canvas hideCountWhenSinglePage
        loading={loading}
        isFetching={isFetching}
        failedEmpty={failedEmpty}
        pagination={pagination}
        itemNoun="ambulances"
        errorBanner={loadError && !failedEmpty ? (
          <ErrorBanner
            title="Ambulances could not load"
            message={loadError}
            onRetry={onRetry}
            testId="ambulances-error-state"
          />
        ) : null}
      >
        <div
          ref={listScrollRef}
          tabIndex={0}
          onKeyDown={handleListKeyDown}
          role="list"
          aria-label="Ambulances list"
          style={{ outline: 'none' }}
          className="mt-3 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar"
        >
          <div data-desktop-ambulance-group className={GROUP_PANEL_FLAT}>
          {loading && <SkeletonRows />}

          {!loading && failedEmpty && (
            <LoadErrorState title="Ambulances did not load" message={loadError} onRetry={onRetry} />
          )}

          {!loading && !failedEmpty && (
            <>
              <AmbulanceListHeader
                sortConfig={sortConfig}
                onSort={onSort}
                selectable={selectable}
                allSelected={allSelected}
                someSelected={someSelected}
                onSelectAll={onSelectAll}
              />

              {ambulances.length === 0 && !loadError && (
                <EmptyState
                  icon={Ambulance}
                  heading={hasFilter
                    ? 'No matching units'
                    : (AMBULANCE_EMPTY_HEADINGS[kpiFilter] || 'No units found')}
                  body={hasFilter
                    ? 'Try a different search or clear the current filters.'
                    : 'Try a different filter or add a unit.'}
                >
                  {hasFilter && (
                    <Button
                      variant="ghost"
                      onClick={onClearFilters}
                      className="h-10 rounded-button bg-muted/30 px-4 text-sm font-semibold text-foreground transition-all hover:bg-foreground/10 active:scale-95"
                    >
                      Clear filters
                    </Button>
                  )}
                </EmptyState>
              )}

              {ambulances.map((ambulance,index) => (
                <React.Fragment key={ambulance.id}>
                {index>0&&<Hairline inset={0}/>}
                <AmbulanceRow
                  ambulance={ambulance}
                  selected={isFocused(ambulance.id)}
                  onFocus={() => setFocused(ambulance.id)}
                  onView={onView}
                  onEdit={onEdit}
                  canManageFleet={canManageFleet}
                  activeActionFeedback={activeActionFeedback}
                  selectable={selectable}
                  checked={selectedIds.includes(ambulance.id)}
                  onToggleSelect={onToggleSelect}
                  onSelectClick={onSelectClick}
                />
                </React.Fragment>
              ))}
            </>
          )}
          </div>
        </div>
      </ActivitySheet>
    </WorkspaceStage>
  );
};
