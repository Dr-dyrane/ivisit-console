import { DirectoryAddButton } from '../../console/DirectoryAdd';
import { HospitalVerificationBadge } from '../../mobile/hospitals/HospitalVerificationBadge';
import React, { useRef } from 'react';
import { Activity, Ambulance, Bed, Hospital, ChartNoAxesCombined, ChevronRight } from 'lucide-react';
import { Button } from '../../ui/button';
import { FadingText } from '../../ui/FadingText';
import { Checkbox } from '../../ui/checkbox';
import { WorkspaceStage } from '../../console/WorkspaceStage';
import { HospitalDirectoryDisclosure } from './HospitalDirectoryDisclosure';
import { GROUP_PANEL_PAGE_CANVAS, Hairline, ROW_TRAILING_META } from '../../mobile/canon/GroupedList';
import { MobileKPIStrip } from '../../mobile/MobileKPIStrip';
import { getMobileHospitalKpis, getHospitalStatus, getMobileHospitalRowModel } from '../../mobile/hospitals/mobileHospitalsModel';
import { getHospitalMobileStats, reportedCount } from '../../mobile/hospitals/hospitalMobileStatsModel';
import {
  ActivitySheet,
  ListRowShell,
  SheetToolbar,
  SortableColumnHeader,
} from '../../console/ActivitySheet';
import {
  EmptyState,
  ErrorBanner,
  LoadErrorState,
  Shimmer,
  SkeletonRows,
  StatusPill,
} from '../../console/primitives';
import { useListKeyboardNav, useScrollResetOnPage } from '../../../hooks/useListKeyboardNav';
import { TableTimestamp } from '../../console/TableTimestamp';
import {
  formatHospitalWait,
  getHospitalRowMarker,
  getHospitalSignal,
  getHospitalStateCount,
  hasActiveHospitalFilters,
  HOSPITAL_EMPTY_HEADINGS,
} from './hospitalPageModel';
import {
  HOSPITAL_GRID_COLS,
  HOSPITAL_GRID_COLS_SELECT,
  HOSPITAL_PROVIDER_KIND_LABEL,
  HOSPITAL_ROW_MARKER_CLASS,
  HOSPITAL_ROW_MARKER_LABEL,
  hospitalStatusLabel,
  hospitalStatusPillClass,
  hospitalToneClass,
} from './hospitalPresentation';
import { HospitalAvatar } from './HospitalAvatar';
import { HospitalDetailRail } from './HospitalDetailRail';

export const HospitalsDesktopWorkspace = ({
  hospitals,
  loading,
  isFetching = false,
  stats,
  filters,
  setFilters,
  kpiFilter,
  setKpiFilter,
  focusedHospital,
  recordWorkflow,
  detailCollapsed,
  onOpenRecord,
  setFocused,
  isFocused,
  setKeyboardFocusedId,
  canEditFocused,
  onView,
  onEdit,
  onClearFilters,
  pagination,
  onCreateHospital,
  openFilters,
  openStats,
  filterSheetOpen,
  loadError,
  onRetry,
  onRefresh,
  moduleRailItems,
  routingPath,
  onRailNavigate,
  sortConfig,
  onSort,
  activeActionFeedback,
  selectable = false,
  selectedIds = [],
  onToggleSelect,
  onSelectClick,
  onSelectAll,
  allSelected = false,
  someSelected = false,
}) => {
  const signalModel = getHospitalSignal({ stats, hospitals, kpiFilter, loadError, filters });
  const signal = {
    ...signalModel,
    icon: Activity,
  };
  const hasFilter = hasActiveHospitalFilters(filters);
  const failedEmpty = Boolean(loadError) && hospitals.length === 0;
  const listScrollRef = useRef(null);

  // The summary describes the actual paginated rows, not the selected facility
  // or the entire network. Unknown reports must not be shown as zero.
  const { beds, fleet, visibleCount } = getHospitalMobileStats(stats, hospitals);
  const coverage = metric => metric.reported < visibleCount ? `${metric.reported}/${visibleCount} reporting` : null;
  const visibleBeds = beds.value ?? 'Not reported';
  const visibleFleet = fleet.value ?? 'Not reported';

  const count = id => getHospitalStateCount({id, stats, hospitals});
  const statusChips = getMobileHospitalKpis({total:count('all'),available:count('available'),busy:count('busy'),full:count('full')});
  statusChips[0] = {...statusChips[0],label:'All'};
  statusChips.push({id:'verified',label:'Verified',value:count('verified'),color:'#0284c7'});

  useScrollResetOnPage(listScrollRef, pagination.currentPage);
  const handleListKeyDown = useListKeyboardNav({
    items: hospitals,
    focusedItem: focusedHospital,
    setFocusedId: setKeyboardFocusedId,
    onOpen: onView,
    scrollRef: listScrollRef,
    rowAttr: 'data-hospital-row',
  });

  return (
    <WorkspaceStage
      moduleRailItems={moduleRailItems}
      activePath="/hospitals"
      routingPath={routingPath}
      onRailNavigate={onRailNavigate}
      rail={(
        <div style={{display:detailCollapsed?'none':'contents'}} aria-hidden={detailCollapsed?true:undefined}>
        <HospitalDetailRail
          workflow={recordWorkflow}
          hospital={focusedHospital}
          loading={loading}
          hasFilter={hasFilter}
          canEdit={canEditFocused}
          onView={onView}
          onEdit={onEdit}
          activeActionFeedback={activeActionFeedback}
        />
        </div>
      )}
    >
      <div className="px-3 shrink-0">
        <HospitalDirectoryDisclosure headline={signal.headline} lead={signal}
          addControl={onCreateHospital && <DirectoryAddButton aria-label="Add hospital" onClick={onCreateHospital} />}
          toneClass={hospitalToneClass[signal.tone]||hospitalToneClass.muted} loading={loading}
          hasFilter={hasFilter} onSignalActivate={signal.actionFilter?()=>setKpiFilter(signal.actionFilter):undefined}
          capacitySummary={(<div data-hospital-capacity-summary className="mt-2 flex flex-wrap items-center gap-2 text-xs font-semibold text-muted-foreground" aria-live="polite">
          {loading ? (
            <>
              <Shimmer className="h-8 w-36 rounded-pill" />
              <Shimmer className="h-8 w-36 rounded-pill" />
            </>
          ) : (
            <>
              <span className="text-xs font-medium">Listed hospitals</span>
              <span className="inline-flex items-center gap-2 rounded-pill surface-card px-3 py-2">
                <Bed className="h-4 w-4 text-amber-600 dark:text-amber-200" />
                Beds available
                <strong className="text-foreground">{visibleBeds}</strong>{coverage(beds) && <span className="font-normal">{coverage(beds)}</span>}
              </span>
              <span className="inline-flex items-center gap-2 rounded-pill surface-card px-3 py-2">
                <Ambulance className="h-4 w-4 text-cyan-600 dark:text-cyan-200" />
                Ambulances reported
                <strong className="text-foreground">{visibleFleet}</strong>{coverage(fleet) && <span className="font-normal">{coverage(fleet)}</span>}
              </span>
            </>
          )}
        </div>)}>
        <MobileKPIStrip kpis={statusChips} activeKpi={kpiFilter||'all'} onKpiClick={setKpiFilter}
          loading={loading} loadingCount={5} animateOnMount={false} wrap={false} />
          <SheetToolbar canvas
            searchValue={filters.search}
            onSearchCommit={(value) => setFilters((prev) => ({ ...prev, search: value }))}
            searchPlaceholder="Search hospitals"
            searchTestId="hospitals-sheet-search"
            onRefresh={onRefresh}
            refreshing={isFetching}
            refreshNoun="hospitals"
            onOpenFilters={openFilters}
            filterSheetOpen={filterSheetOpen}
            filtersActive={hasFilter}
            primarySlot={<Button variant="ghost" onClick={openStats} aria-label="Hospital stats" className="h-11 gap-2 rounded-pill surface-control px-3 text-xs font-medium"><ChartNoAxesCombined className="h-4 w-4"/>Stats</Button>}
          />
        </HospitalDirectoryDisclosure>
      </div>

      <ActivitySheet canvas
        loading={loading}
        isFetching={isFetching}
        failedEmpty={failedEmpty}
        pagination={pagination}
        itemNoun="hospitals" hideCountWhenSinglePage

        errorBanner={loadError && !failedEmpty ? (
          <ErrorBanner
            title="Hospitals could not load"
            message={loadError}
            onRetry={onRetry}
            testId="hospitals-error-state"
          />
        ) : null}
      >
        <div
          ref={listScrollRef}
          role="region"
          tabIndex={0}
          onKeyDown={handleListKeyDown}
          aria-label="Hospitals list"
          style={{ outline: 'none' }}
          className="mt-3 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar"
        >
          <div data-desktop-hospital-group className={GROUP_PANEL_PAGE_CANVAS}>
          {loading && <SkeletonRows />}

          {!loading && failedEmpty && (
            <LoadErrorState title="Hospitals did not load" message={loadError} onRetry={onRetry} />
          )}

          {!loading && !failedEmpty && (
            <>
              <HospitalListHeader
                sortConfig={sortConfig}
                onSort={onSort}
                selectable={selectable}
                allSelected={allSelected}
                someSelected={someSelected}
                onSelectAll={onSelectAll}
              />

              {hospitals.length === 0 && !loadError && (
                <EmptyState
                  icon={Hospital}
                  heading={hasFilter ? 'No matching hospitals' : (HOSPITAL_EMPTY_HEADINGS[kpiFilter] || 'No hospitals found')}
                  body={hasFilter ? 'Try a different search or clear the current filters.' : 'Try a different filter or refresh the facility list.'}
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

              {hospitals.map((hospital,index) => (
                <React.Fragment key={hospital.id}>{index>0 && <Hairline inset={0}/>}<HospitalRow
                  hospital={hospital}
                  selected={isFocused(hospital.id)}
                  onFocus={() => onOpenRecord ? onOpenRecord(hospital) : setFocused(hospital.id)}
                  onView={onOpenRecord || onView}
                  selectable={selectable}
                  checked={selectedIds.includes(hospital.id)}
                  onToggleSelect={onToggleSelect}
                  onSelectClick={onSelectClick}
                /></React.Fragment>
              ))}
            </>
          )}
          </div>
        </div>
      </ActivitySheet>
    </WorkspaceStage>
  );
};

const HospitalListHeader = ({
  sortConfig,
  onSort,
  selectable = false,
  allSelected = false,
  someSelected = false,
  onSelectAll,
}) => (
  <div className={`grid ${selectable ? HOSPITAL_GRID_COLS_SELECT : HOSPITAL_GRID_COLS} items-center gap-2 px-4 pb-3 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground`}>
    {selectable && (
      <Checkbox
        checked={someSelected ? 'indeterminate' : allSelected}
        onCheckedChange={onSelectAll}
        onClick={(event) => event.stopPropagation()}
        aria-label={allSelected ? 'Clear selection' : 'Select all facilities'}
        className="h-4 w-4"
      />
    )}
    <span>Facility</span>
    <span>Status</span>
    <span>Beds</span>
    <span>Wait</span>
    <SortableColumnHeader label="Created" className="ml-auto" sortKey="created_at" sortConfig={sortConfig} onSort={onSort} />
    <span className="sr-only">Action</span>
  </div>
);

const HospitalRow = ({
  hospital,
  selected,
  onFocus,
  onView,
  selectable = false,
  checked = false,
  onToggleSelect,
  onSelectClick,
}) => {
  const statusKey = getHospitalStatus(hospital);
  const statusLabel = hospital.retired_at?'Retired':hospitalStatusLabel[statusKey] || statusKey.replace(/_/g, ' ');
  const facilityName = hospital.name || 'Unnamed hospital';
  // Provenance chip only when it carries dispatch signal (demo, non-hospital
  // kind, unreviewed import); unknown provenance renders nothing.
  const rowMarker = getHospitalRowMarker(hospital);
  const rowMarkerLabel = rowMarker
    ? (rowMarker.key === 'kind'
      ? (HOSPITAL_PROVIDER_KIND_LABEL[rowMarker.kindKey] || rowMarker.kindKey.replace(/_/g, ' '))
      : HOSPITAL_ROW_MARKER_LABEL[rowMarker.key])
    : null;

  return (
    <ListRowShell grouped
      id={hospital.id}
      dataAttrName="data-hospital-row"
      gridCols={selectable ? HOSPITAL_GRID_COLS_SELECT : HOSPITAL_GRID_COLS}
      selected={selected}
      onFocus={onFocus}
      onOpen={() => onView(hospital)}
    >
      {selectable && (
        <Checkbox
          checked={checked}
          onCheckedChange={(value) => onToggleSelect?.(hospital.id, value)}
          onClick={(event) => {
            onSelectClick?.(event);
            event.stopPropagation();
          }}
          aria-label={checked ? `Deselect ${facilityName}` : `Select ${facilityName}`}
          className="h-4 w-4"
        />
      )}
      <span className="flex min-w-0 items-center gap-3">
        <HospitalAvatar hospital={hospital} />
        <span className="min-w-0 flex-1">
          <span className="flex min-w-0 items-center gap-1.5">
            <FadingText data-hospital-name className="text-sm font-semibold text-foreground" title={facilityName}>{facilityName}</FadingText>
            <HospitalVerificationBadge verified={hospital.verified} />
          </span>
          <FadingText data-hospital-address className="text-xs text-muted-foreground" title={hospital.address}>{hospital.address || 'No address provided'}</FadingText>
        </span>
      </span>

      <span className="flex min-w-0 flex-wrap items-center gap-1.5">
        <StatusPill
          compact
          label={statusLabel}
          className={hospitalStatusPillClass[statusKey] || 'bg-muted/40 text-muted-foreground'}
        />
        {rowMarker && (
          <span className={`rounded-pill px-2 py-0.5 text-[10px] font-semibold ${HOSPITAL_ROW_MARKER_CLASS[rowMarker.key]}`}>
            {rowMarkerLabel}
          </span>
        )}
      </span>

      <span data-hospital-bed-meta className={ROW_TRAILING_META}>
        {reportedCount(hospital.total_beds) === 0 && reportedCount(hospital.available_beds) === 0 ? <span className="text-xs">Not configured</span> : reportedCount(hospital.available_beds) ?? <span title="Not reported" aria-label="Beds not reported">—</span>}
      </span>

      <span className="text-sm tabular-nums text-muted-foreground">
        {formatHospitalWait(hospital.emergency_wait_time_minutes)}
      </span>

      <div><TableTimestamp value={hospital.created_at} prefix="hospital"/><span className="block text-[10px] text-muted-foreground" title="Availability report">{getMobileHospitalRowModel(hospital).freshness ? "Reported "+getMobileHospitalRowModel(hospital).freshness : "No availability update"}</span></div>

      <Button
        variant="ghost"
        size="sm"
        onClick={(event) => {
          event.stopPropagation();
          onView(hospital);
        }}
        className="justify-self-end h-8 w-8 rounded-pill p-0 text-muted-foreground transition-all duration-200 hover:bg-foreground/10 hover:text-foreground active:scale-95"
        aria-label={`View details for ${facilityName}`}
      >
        <ChevronRight className="h-4 w-4" aria-hidden="true" />
      </Button>
    </ListRowShell>
  );
};
