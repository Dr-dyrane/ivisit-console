import React, { useMemo } from 'react';
import { CalendarClock, Stethoscope, Siren } from 'lucide-react';
import {
  PINNED_VISIT_STATE_IDS,
  VISIT_KPI_IMPORTANCE,
  getVisitAvatarClass,
  getVisitStateIdentity,
  getVisitSignal,
  visitToneClass,
  getVisitStateCount,
  hasActiveVisitFilters,
  visitStateOptions,
  visitStatusPillClass,
} from '../pages/visits/visitPageModel';
import { visitRowProjection, getVisitStatusKey } from '../../utils/visitRowProjection';
import { formatRequestDayTime } from '../../utils/requestDisplay';
import { formatVisitInFacilityTimezone } from '../../services/visits/normalization';
import { visitWhen } from '../mobile/visits/mobileVisitsModel';
import { resolveVital } from '../../constants/vitalTracks';
import { SignalPanel } from '../console/SignalPanel';
import { CanonicalDirectoryLayout } from './CanonicalDirectoryLayout';
import { TabletCollectionPage, TABLET_FOCUS_RING } from './TabletCollectionPage';
import { VisitSourceToggle } from '../pages/visits/VisitSourceToggle';

export const TabletVisits = ({
  visits = [],
  loading = false,
  isFetching = false,
  count,
  statistics,
  filters = {},
  setFilters,
  activeKpi = 'all',
  onKpiChange,
  viewMode = 'all',
  onViewModeChange,
  scheduledViewEnabled = false,
  onView,
  onRefresh,
  errorMessage,
  onRetry,
  onViewAnalytics,
  onOpenFilters,
  filterSheetOpen = false,
  pagination,
  selectionEnabled = false,
  selectedIds = [],
  onSelect,
  onSelectClick,
  onSelectAll,
  allSelected,
  someSelected,
  focusedVisit,
  onFocusVisit,
  detail,
  renderRecordDetail,
}) => {
  const kpis = useMemo(() => visitStateOptions.map((option) => ({
    ...option,
    label: viewMode === "scheduled" && option.id === "cancelled" ? "Cancelled or missed" : option.label,
    value: getVisitStateCount({ id: option.id, stats: statistics, visits }),
    color: resolveVital('visit', option.id)?.accent || 'hsl(var(--muted-foreground))',
  })), [statistics, visits, viewMode]);

  const records = useMemo(() => visits.map((visit) => {
    const row = visitRowProjection(visit);
    return {
      id: visit.id,
      source: visit,
      title: row.patientName,
      subtitle: row.careTeam.kind === 'responder' ? `Driver: ${row.careTeam.name} · ${formatRequestDayTime(visitWhen(visit))}` : visit.sourceKind === 'scheduled_visit' ? formatVisitInFacilityTimezone(visit) : formatRequestDayTime(visitWhen(visit)),
      meta: undefined,
      trailing: visit.sourceKind === "scheduled_visit" ? visit.careModeLabel : undefined,
      statusLabel: row.statusLabel,
      statusMarker: getVisitStateIdentity(row.statusKey).icon,
      statusClass: visitStatusPillClass[row.statusKey === "no_show" ? "cancelled" : row.statusKey],
      icon: visit.sourceKind === 'scheduled_visit' ? CalendarClock : row.careTeam.kind === 'responder' ? Siren : Stethoscope,
      iconClass: getVisitAvatarClass(visit),
    };
  }), [visits]);

  // Compact tablet shares the phone's cumulative, exact scoped directory.
  const footer = pagination?.hasNextPage ? (
    <button type="button" onClick={pagination.nextPage} disabled={loading || isFetching}
      className={`h-11 w-full rounded-button bg-foreground/[0.06] text-xs font-semibold text-foreground transition-all active:scale-[0.98] disabled:opacity-50 ${TABLET_FOCUS_RING}`}>
      {isFetching ? 'Loading...' : 'Load more'}
    </button>
  ) : null;

  const signal = getVisitSignal({stats:statistics,visits,kpiFilter:activeKpi,loadError:errorMessage,viewMode,scopedCount:count});
  return (
    <CanonicalDirectoryLayout name="Visits" records={visits} focused={focusedVisit} onFocus={onFocusVisit}
      renderDetail={(visit, layout)=>visit&&renderRecordDetail?renderRecordDetail(visit,layout):detail}
      renderDirectory={(selectRecord,activeRecordId)=><TabletCollectionPage canvas directoryOnly
      headingSlot={<SignalPanel compact prominent signal={{...signal,subhead:null}} loading={loading} toneClassMap={visitToneClass}/>}
      kpiWrap={false} compactIdentity scopeControlBelow
      records={records}
      groupRecords={{ getDate: record => visitWhen(record.source), getStatus: record => getVisitStatusKey(record.source.status), upcomingFirst: viewMode === "scheduled" }}
      kpis={kpis}
      activeKpi={activeKpi}
      onKpiChange={onKpiChange}
      kpiPinnedIds={PINNED_VISIT_STATE_IDS}
      kpiImportance={VISIT_KPI_IMPORTANCE}
      loading={loading}
      isFetching={isFetching}
      error={errorMessage}
      onRetry={onRetry}
      onRefresh={onRefresh}
      searchValue={filters.search || ''}
      onSearchCommit={(value) => setFilters?.((current) => ({ ...current, search: value }))}
      searchPlaceholder="Search ID, facility, clinician..."
      onOpenFilters={onOpenFilters}
      filtersActive={hasActiveVisitFilters(filters)}
      filterSheetOpen={filterSheetOpen}
      onOpenAnalytics={onViewAnalytics}
      scopeControl={scheduledViewEnabled ? (
        <VisitSourceToggle
          viewMode={viewMode}
          onChange={onViewModeChange}
          surface="tablet"
        />
      ) : null}
      focusedId={activeRecordId}
      onFocus={id=>selectRecord(visits.find(visit=>visit.id===id))}
      onOpen={selectRecord}
      selectable={selectionEnabled}
      selectedIds={selectedIds}
      onToggleSelect={onSelect}
      onSelectClick={onSelectClick}
      onSelectAll={onSelectAll}
      scrollResetKey={viewMode}
      allSelected={allSelected}
      someSelected={someSelected}
      emptyTitle={activeKpi === 'scheduled' ? 'No scheduled visits' : 'No visits found'}
      emptyBody="Visits in this scope will appear here."
      countLabel={`${count ?? visits.length} ${viewMode === "scheduled" ? "appointments" : "visits"}`}
      footer={footer}
    />}/>
  );
};

export default TabletVisits;
