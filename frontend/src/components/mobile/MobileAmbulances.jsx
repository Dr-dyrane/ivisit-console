import React from 'react';
import { Ambulance, Plus, Trash2 } from 'lucide-react';
import {
  OverviewGroup,
  MobileHeading,
  SearchRow,
  SkeletonGroupPanel,
  UpdatingPillRow,
  useSkeletonWarmup,
} from './canon';
import { Button } from '../ui/button';
import { SignalEyebrow } from '../console/SignalPanel';
import { getFleetDirectorySignal } from '../pages/ambulances/ambulancePageModel';
import { resolveAmbulanceSignal, ambulanceToneClass } from '../pages/ambulances/ambulancePresentation';
import { MobileKPIStrip } from './MobileKPIStrip';
import { MobileSelectionBar } from './MobileSelectionBar';
import { PullToRefresh } from './PullToRefresh';
import { MobilePageShell } from './MobilePageShell';
import {
  MobileListEnd,
  MobileListEmpty,
  MobileListLoadMore,
  MobileListLoadingMore,
} from './MobileListStates';
import { MobileAmbulancesAtlasLayer } from './ambulances/MobileAmbulancesAtlasLayer';
import { MobileAmbulanceDetailSheet } from './ambulances/MobileAmbulanceDetailSheet';
import { MobileAmbulanceRow } from './ambulances/MobileAmbulanceRow';
import { useMobileAmbulancesController } from './ambulances/useMobileAmbulancesController';

export const MobileAmbulances = ({
  ambulances,
  loading,
  statistics,
  exactCount,
  filters,
  setFilters,
  kpiFilter,
  setKpiFilter,
  onView,
  onEdit,
  onRefresh,
  onViewAnalytics,
  onOpenAdd, onClearFilters,
  isAdmin,
  isOrgAdmin,
  onOpenFilters,
  filterSheetOpen = false,
  analyticsOpen = false,
  hasMore,
  onLoadMore,
  isFetching = false,
  errorMessage = null,
  onRetry,
  selectionEnabled = false,
  selectedIds = [],
  onSelect,
  onSelectAll,
  onSelectRecord, activeRecordId,
}) => {
  const warmingUp = useSkeletonWarmup();
  const controller = useMobileAmbulancesController({
    ambulances,
    loading,
    statistics,
    exactCount,
    filters,
    kpiFilter,
    hasMore,
    onLoadMore,
    isFetching,
    isAdmin,
    isOrgAdmin,
    selectionEnabled,
    selectedIds,
    warmingUp,
  });

  const {
    observerTarget,
    activeAmbulance,
    setActiveAmbulance,
    canManage,
    selectedIdSet,
    selectionMode,
    refetching,
    ambulanceKPIs,
    displayAmbulances,
    isBuffering,
    showTopSectionLoading,
    scopeCount,
    hasFilter,
    fleetGroups,
    fleetGrouping,
    armed,
    requestLoad,
  } = controller;

  const signal = resolveAmbulanceSignal(getFleetDirectorySignal({stats:statistics,ambulances:displayAmbulances,kpiFilter,loadError:errorMessage,exactCount,filters}));
  const onSignalActivate = signal.iconKey === 'error' ? onRetry : (hasFilter || kpiFilter !== 'all') ? onClearFilters : undefined;
  return (
    <PullToRefresh onRefresh={onRefresh}>
      <MobilePageShell
        animatePageLoad={false}
        contentClassName="relative min-h-[calc(100dvh-3rem)] overflow-hidden px-0 pb-32 pt-8 text-foreground"
      >
        <MobileAmbulancesAtlasLayer />

        <div data-canonical-content-frame className="relative z-10 space-y-4">
          <MobileHeading
            title={signal.headline}
            prominent hideSummary
            leading={<SignalEyebrow quiet label={signal.label} icon={signal.icon} className={`inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-xs font-semibold ${ambulanceToneClass[signal.tone]||ambulanceToneClass.muted}`} onActivate={onSignalActivate} actionLabel={signal.iconKey==='error'?'Retry fleet':'Show all units'}/>}
            noun="unit"
            count={scopeCount}
            showSkeleton={showTopSectionLoading}
            failedEmpty={Boolean(errorMessage) && displayAmbulances.length === 0}
          />

          <MobileKPIStrip
            loading={showTopSectionLoading}
            wrap={false}
            kpis={ambulanceKPIs}
            activeKpi={kpiFilter || 'all'}
            onKpiClick={(id) => setKpiFilter?.(id)}
          />

          <section data-mobile-canvas-gutter className="px-4">
            <SearchRow
              placeholder="Search ambulances..."
              search={filters?.search || ''}
              onSearchCommit={(value) => setFilters((current) => ({ ...current, search: value }))}
              entityLabel="fleet"
              onOpenFilters={onOpenFilters}
              filterSheetOpen={filterSheetOpen}
              hasFilter={hasFilter}
              onOpenStats={canManage ? onViewAnalytics : null}
              statsOpen={analyticsOpen}
              scopeControl={canManage&&onOpenAdd?<Button variant="navbar" size="icon" aria-label="Add unit" title="Add unit" onClick={onOpenAdd}><Plus className="h-4 w-4"/></Button>:null}
              statsLabel="Open fleet statistics"
            />

            <UpdatingPillRow show={(refetching || isBuffering) && !showTopSectionLoading} />

            <div className="mt-3 space-y-2">
              {selectionEnabled && (
                <MobileSelectionBar
                  count={selectedIdSet.size}
                  onSelectAll={() => onSelectAll?.(true)}
                  onClear={() => onSelectAll?.(false)}
                >
                  <button
                    type="button"
                    disabled
                    aria-label="Bulk fleet deletion is locked until authorized"
                    title="Bulk fleet deletion is locked until authorized"
                    className="flex h-8 w-8 items-center justify-center rounded-button bg-destructive/12 text-destructive opacity-40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </MobileSelectionBar>
              )}

              {errorMessage && displayAmbulances.length > 0 && (
                <div
                  className="rounded-card bg-destructive/10 p-4 text-destructive"
                  data-testid="mobile-ambulances-degraded-state"
                >
                  <p className="text-sm font-semibold">Fleet did not refresh</p>
                  <p className="mt-1 text-xs text-destructive/75">
                    Showing the last loaded fleet rows.
                  </p>
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="mt-3 h-9 rounded-inner bg-destructive/10 px-4 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/15 active:scale-[0.96]"
                    >
                      Try again
                    </button>
                  )}
                </div>
              )}

              {showTopSectionLoading ? (
                <SkeletonGroupPanel rows={6} />
              ) : (
                <div className="space-y-[18px]">
                  {fleetGroups.map((group) => (
                    <OverviewGroup key={group.key} label={group.label} count={group.items.length} items={group.items} frosted hairlineInset={62} isPinned={ambulance=>ambulance.id===activeRecordId||ambulance.id===activeAmbulance?.id||selectedIdSet.has(ambulance.id)} render={ambulance=>(<MobileAmbulanceRow
                            ambulance={ambulance}
                            showStation={fleetGrouping!=='station'}
                            onOpen={onSelectRecord || setActiveAmbulance}
                            active={activeRecordId===ambulance.id} inlineDetail={Boolean(onSelectRecord)}
                            selectionEnabled={selectionEnabled}
                            selectedIdSet={selectedIdSet}
                            selectionMode={selectionMode}
                            onSelect={onSelect}
                          />)}/>
                  ))}
                </div>
              )}

              <div
                ref={observerTarget}
                className="min-h-[64px] flex flex-col items-center justify-center gap-2"
              >
                {refetching
                  && !showTopSectionLoading
                  && hasMore
                  && displayAmbulances.length > 0
                  && <MobileListLoadingMore />}
                {!loading && !refetching && hasMore && (
                  <MobileListLoadMore
                    armed={armed}
                    onRequest={requestLoad}
                    labelTone="plain"
                  />
                )}
                {!loading && !hasMore && displayAmbulances.length > 0 && (
                  <MobileListEnd label="End of fleet list" />
                )}
              </div>

              {displayAmbulances.length === 0 && !loading && !showTopSectionLoading && (
                <MobileListEmpty
                  icon={Ambulance}
                  label={errorMessage ? 'Fleet did not load' : 'No ambulances found'}
                  reason={filters?.search ? 'search' : hasFilter ? 'filtered' : 'empty'}
                  hint={errorMessage
                    ? 'Try again before treating the fleet as empty.'
                    : filters?.search
                      ? `No units match "${filters.search}".`
                      : hasFilter
                        ? 'Try resetting filters to see the full fleet.'
                        : 'Units will appear here once registered.'}
                  onRecover={!errorMessage && (filters?.search || hasFilter)
                    ? onClearFilters || (() => setFilters(() => ({})))
                    : undefined}
                  recoverLabel={!errorMessage && filters?.search
                    ? 'Clear Search'
                    : !errorMessage && hasFilter
                      ? 'Reset Filters'
                      : undefined}
                  labelTone="plain"
                />
              )}
            </div>
          </section>
        </div>

        {!onSelectRecord && <MobileAmbulanceDetailSheet
          ambulance={activeAmbulance}
          canManage={canManage}
          onClose={() => setActiveAmbulance(null)}
          onView={onView}
          onEdit={onEdit}
        />}
      </MobilePageShell>
    </PullToRefresh>
  );
};

// grammar:loadmore-append=ambulancePageModel owns the growing server window.
