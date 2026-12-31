// grammar:heading=HospitalDirectoryDisclosure owns the accessible page headline and exact scope summary in both states
// grammar:loadmore-append=useHospitalsPageController growing server prefix (20,40,60...)
import { DirectoryAddButton } from '../console/DirectoryAdd';
import React, {useEffect} from 'react';
import { Hospital, Trash2 } from 'lucide-react';
import {
  OverviewGroup,
  SearchRow,
  SkeletonGroupPanel,
  UpdatingPill,
} from './canon';
import { MobileKPIStrip } from './MobileKPIStrip';
import { MobileSelectionBar } from './MobileSelectionBar';
import { PullToRefresh } from './PullToRefresh';
import { MobilePageShell } from './MobilePageShell';
import {
  MobileListEmpty,
  MobileListEnd,
  MobileListLoadingMore,
  MobileListLoadMore,
} from './MobileListStates';
import { MobileHospitalsAtlasLayer } from './hospitals/MobileHospitalsAtlasLayer';
import { MobileHospitalRow } from './hospitals/MobileHospitalRow';
import { MobileHospitalDetailSheet } from './hospitals/MobileHospitalDetailSheet';
import { useMobileHospitalsController } from './hospitals/useMobileHospitalsController';
import { hasMobileHospitalFilters } from "./hospitals/mobileHospitalsModel";
import { getHospitalLead, getHospitalHeadline } from './hospitals/hospitalMobileStatsModel';
import { ROW_IDENTITY_TONES } from './canon/GroupedList';
import { HospitalDirectoryDisclosure } from '../pages/hospitals/HospitalDirectoryDisclosure';

export const MobileHospitals = ({
  hospitals,
  pagingScope,
  loading,
  statistics,
  filters,
  setFilters,
  onView,
  onSelectHospital,
  onInitialHospital,
  activeHospitalId,
  adaptiveTablet=false,
  inlineDetail=false,
  onEdit,
  onDelete,
  onSchedule,
  onRefresh,
  isAdmin,
  isOrgAdmin,
  onOpenFilters,
  onCreateHospital,
  onOpenStats,
  statsOpen=false,
  filterSheetOpen = false,
  hasMore,
  onLoadMore,
  isFetching = false,
  errorMessage = null,
  onRetry,
  canDelete = false,
  selectionEnabled = false,
  selectedIds = [],
  onSelect,
  onSelectAll,
}) => {
  const controller = useMobileHospitalsController({
    hospitals,
    pagingScope,
    loading,
    statistics,
    filters,
    setFilters,
    hasMore,
    onLoadMore,
    isFetching,
    isAdmin,
    isOrgAdmin,
    selectionEnabled,
    selectedIds,
  });

  // Use the actual first displayed row (after scoped results, grouping and filters).
  const firstVisibleHospital=controller.hospitalGroups[0]?.items[0];
  useEffect(()=>{
    if(!loading&&!controller.showTopSectionLoading&&!controller.isBuffering&&!controller.refetching&&controller.settledRows&&!errorMessage) {
      onInitialHospital?.(firstVisibleHospital,controller.displayHospitals);
    }
  },[loading,controller.showTopSectionLoading,controller.isBuffering,controller.refetching,controller.settledRows,controller.displayHospitals,firstVisibleHospital,onInitialHospital,errorMessage]);

  const searching=Boolean(filters?.search?.trim());
  const lead=getHospitalLead({searching,rows:hospitals,stats:statistics,loading:controller.showTopSectionLoading,error:Boolean(errorMessage),scopeCount:controller.scopeCount,statusFilter:filters?.verified?'verified':(filters?.status||'all')});

  return (
    <PullToRefresh onRefresh={onRefresh}>
      <MobilePageShell
        animatePageLoad={false}
        contentClassName="relative min-h-[calc(100dvh-3rem)] overflow-hidden px-0 pb-32 pt-8 text-foreground"
      >
        <MobileHospitalsAtlasLayer />
        <div data-hospital-content-frame className="relative z-10 space-y-4">
          <section data-mobile-canvas-gutter className="px-4">
            <HospitalDirectoryDisclosure headline={getHospitalHeadline({searching,stats:statistics,loading:controller.showTopSectionLoading,error:Boolean(errorMessage)})}
              addControl={onCreateHospital && <DirectoryAddButton aria-label="Add hospital" onClick={onCreateHospital} />}
              lead={lead}
              toneClass={ROW_IDENTITY_TONES[lead.tone]||ROW_IDENTITY_TONES.primary}
              loading={controller.showTopSectionLoading}
              hasFilter={controller.hasFilter||Boolean(filters?.search)}
              onSignalActivate={lead.actionFilter?()=>controller.handleStatusFilter(lead.actionFilter):undefined}
              onOpenFilters={onOpenFilters} filterOpen={filterSheetOpen} filtersActive={hasMobileHospitalFilters({...filters,search:''})}
              onOpenStats={onOpenStats} statsOpen={statsOpen}
            >
              <SearchRow focusedDirectory placeholder="Search hospitals" searchAriaLabel="Search hospitals"
                search={filters?.search || ''}
                onSearchCommit={(value) => setFilters((previous) => ({ ...previous, search: value }))}/>
              <MobileKPIStrip loading={controller.showTopSectionLoading} wrap={false} kpis={controller.kpis}
                activeKpi={controller.activeStatusFilter} onKpiClick={controller.handleStatusFilter} animateOnMount={false}/>
            </HospitalDirectoryDisclosure>
          </section>
          <section data-mobile-canvas-gutter className="px-4">

            <div className="relative mt-4 h-0" data-hospital-refetch-slot>
              {(controller.refetching || controller.isBuffering) && !controller.showTopSectionLoading &&
                <div className="absolute right-0 bottom-0"><UpdatingPill /></div>}
            </div>

            <div className="mt-3 space-y-2">
              {selectionEnabled && (
                <MobileSelectionBar
                  count={controller.selectedIdSet.size}
                  onSelectAll={() => onSelectAll?.(true)}
                  onClear={() => onSelectAll?.(false)}
                >
                  <button
                    type="button"
                    disabled
                    aria-label="Facility deletion is locked until authorized"
                    title="Facility deletion is locked until authorized"
                    className="flex h-8 w-8 items-center justify-center rounded-button bg-destructive/12 text-destructive opacity-40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </MobileSelectionBar>
              )}

              {errorMessage && controller.displayHospitals.length > 0 && (
                <div
                  className="rounded-card bg-destructive/10 p-4 text-destructive"
                  data-testid="mobile-hospitals-degraded-state"
                >
                  <p className="text-sm font-semibold">Hospitals did not refresh</p>
                  <p className="mt-1 text-xs text-destructive/75">Showing the last loaded facility rows.</p>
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

              {controller.showTopSectionLoading ? (
                <div role="status" aria-label="Loading hospitals"><SkeletonGroupPanel rows={4} trailing="pill" /></div>
              ) : (
                <div className="space-y-[18px]">
                  {controller.hospitalGroups.map((group) => (
                    <OverviewGroup surface="page" key={group.key} label={group.label} count={group.items.length} items={group.items} frosted hairlineInset={62} isPinned={hospital=>hospital.id===activeHospitalId||hospital.id===controller.activeHospital?.id||controller.selectedIdSet.has(hospital.id)} render={hospital=>(<MobileHospitalRow
                            hospital={hospital}
                            onOpen={onSelectHospital||controller.setActiveHospital}
                            selectionEnabled={selectionEnabled}
                            selected={controller.selectedIdSet.has(hospital.id)}
                            current={activeHospitalId===hospital.id}
                            inlineDetail={inlineDetail}
                            selectionMode={controller.selectionMode}
                            onSelect={onSelect}
                          />)}/>
                  ))}
                </div>
              )}

              <div
                ref={controller.observerTarget}
                className="min-h-[64px] flex flex-col items-center justify-center gap-2"
              >
                {controller.refetching && !controller.showTopSectionLoading && hasMore && controller.displayHospitals.length > 0 && (
                  <MobileListLoadingMore />
                )}
                {!loading && !controller.refetching && hasMore && (
                  <MobileListLoadMore armed={controller.armed} onRequest={controller.requestLoad} labelTone="plain" />
                )}
                {!loading && !hasMore && controller.displayHospitals.length > 0 && (
                  <MobileListEnd label="End of hospital list" />
                )}
              </div>

              {controller.displayHospitals.length === 0 && !loading && !controller.showTopSectionLoading && (
                <MobileListEmpty
                  icon={Hospital}
                  label={errorMessage ? 'Hospitals did not load' : 'No hospitals found'}
                  reason={filters?.search ? 'search' : controller.hasFilter ? 'filtered' : 'empty'}
                  hint={errorMessage
                    ? 'Try again before treating the network as empty.'
                    : filters?.search
                      ? `No hospitals match "${filters.search}".`
                      : controller.hasFilter
                        ? 'Try resetting filters to see the full network.'
                        : 'Facilities will appear here once registered.'}
                  onRecover={errorMessage ? onRetry : (filters?.search || controller.hasFilter)
                    ? () => setFilters(() => ({}))
                    : undefined}
                  recoverLabel={errorMessage ? 'Try again' : filters?.search
                    ? 'Clear Search'
                    : !errorMessage && controller.hasFilter
                      ? 'Reset Filters'
                      : undefined}
                  labelTone="plain"
                />
              )}
            </div>
          </section>
        </div>

        {!onSelectHospital&&<MobileHospitalDetailSheet
          activeHospital={controller.activeHospital}
          setActiveHospital={controller.setActiveHospital}
          onView={onView}
          onEdit={onEdit}
          onDelete={onDelete}
          onSchedule={onSchedule}
          canDelete={canDelete}
          canManage={controller.canManage}
          triggerFromEvent={controller.triggerFromEvent}
        />}
      </MobilePageShell>
    </PullToRefresh>
  );
};
