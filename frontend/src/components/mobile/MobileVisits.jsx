import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
    AlertCircle,
    Calendar,
    CalendarClock,
    Clock,
    Edit,
    Eye,
    Hash,
    Hospital,
    MapPin,
    Siren,
    Stethoscope,
    Trash2,
} from 'lucide-react';
import { PullToRefresh } from './PullToRefresh';
import { MobilePageShell } from './MobilePageShell';
import { MobileKPIStrip } from './MobileKPIStrip';
import { MobileListEnd, MobileListEmpty, MobileListLoadMore, MobileListLoadingMore } from './MobileListStates';
import { MobileDetailSheet } from './MobileDetailSheet';
import { MobileSelectionBar } from './MobileSelectionBar';
import { useFeedback } from '../../hooks/useFeedback';
import { FEEDBACK_TYPES } from '../../contexts/FeedbackContext';
import { useStableList } from './useStableList';
import { useLoadMoreControl } from './useLoadMoreControl';
// Mobile canon kit: the grouped-list grammar, loading truth, search row, and
// heading live in shared components (extraction source: CANON_COMPONENT_SPECS.md);
// this page keeps only its DOMAIN - visit projection, states, sheet, empty logic.
import { useSkeletonWarmup, UpdatingPillRow, SkeletonGroupList } from './canon/Loading';
import { GroupedList } from './canon/GroupedList';
import { SearchRow } from './canon/SearchRow';
import { MobileHeading } from './canon/MobileHero';
import { LOAD_MORE_ROOT_MARGIN } from './canon/constants';
import { visitRowProjection, getVisitStatusKey } from '../../utils/visitRowProjection';
import { formatVisitInFacilityTimezone } from '../../services/visits/normalization';
import {
    createMobileVisitAccumulator,
    getVisitQueryScopeKey,
    mergeMobileVisitPageSnapshot,
} from '../../services/visits/pageProjection';
import { formatRequestDayTime } from '../../utils/requestDisplay';
import { resolveVital } from '../../constants/vitalTracks';
import {
    countNumber,
    getMobileVisitStateCount,
    hasMobileVisitFilters,
    mobileVisitStates,
    visitWhen,
} from './visits/mobileVisitsModel';
import { MobileVisitErrorBanner, MobileVisitRow } from './visits/MobileVisitRows';
import { SignalEyebrow } from '../console/SignalPanel';
import { getVisitSignal, visitStateOptions, visitToneClass } from '../pages/visits/visitPageModel';
import { VisitSourceToggle } from '../pages/visits/VisitSourceToggle';

/**
 * MobileVisits — the Visits mobile surface on the MobileEmergency list grammar:
 * flat header + chip strip + flat search row + iOS-Settings recency-grouped frosted
 * panels + MobileDetailSheet reveal. Search/KPI truth stays service-owned (the page
 * refetches); this component renders and accumulates, it never re-filters locally.
 */
export const MobileVisits = ({
    visits,
    loading,
    // Background-refetch signal (wired by the desktop conversion): the Updating
    // pill + local load-more spinner; the list never re-skeletons on refetch.
    isFetching = false,
    // Visible-scope total (the page's filtered count); statistics-derived fallback.
    count,
    statistics,
    filters,
    setFilters,
    activeKpi = 'all',
    onKpiChange,
    onView,
    onEdit,
    onManageScheduledVisit,
    canManageScheduledVisit,
    viewMode = 'all',
    onViewModeChange,
    scheduledViewEnabled = false,
    pageSnapshot = null,
    onDelete,
    onRefresh,
    errorMessage,
    onRetry,
    onViewAnalytics,
    isAdmin,
    isOrgAdmin,
    canEdit = isAdmin || isOrgAdmin,
    canDelete = false,
    selectionEnabled = false,
    selectedIds = [],
    onSelect,
    onSelectAll,
    onOpenFilters,
    hasMore,
    onLoadMore,
}) => {
    const observerTarget = useRef(null);
    // Multi-select restored 2026-07-10 as a fail-closed MIRROR of desktop: the selection
    // MECHANISM renders but the bulk WRITE stays locked — VisitsPage's only bulk control
    // is a disabled bulk change, so mobile shows
    // the same disabled bar, never a live mutation. Gated by selectionEnabled (page: isAdmin).
    const selectedIdSet = useMemo(() => new Set(selectedIds || []), [selectedIds]);
    const selectionMode = selectionEnabled && selectedIdSet.size > 0;
    
    const { triggerFromEvent } = useFeedback();
    // Forced skeleton on every mount (canon useSkeletonWarmup): guarantees a
    // skeleton-first load on cached bottom-nav navigation, not just on refresh.
    const warmingUp = useSkeletonWarmup();

    // Each successful range replaces its previous page snapshot. The server scope
    // key carries all filters, including care_mode, so rows cannot cross scopes.
    const filterSignature = pageSnapshot?.scopeKey || getVisitQueryScopeKey({
        filters,
        kpiFilter: activeKpi,
        viewMode,
    });
    const accumulatorRef = useRef(createMobileVisitAccumulator());
    const visitRows = useMemo(() => {
        return mergeMobileVisitPageSnapshot(accumulatorRef.current, {
            pageStart: pageSnapshot?.start || 0,
            scopeKey: filterSignature,
            totalCount: pageSnapshot?.totalCount ?? count,
            visits,
        });
    }, [count, filterSignature, pageSnapshot?.start, pageSnapshot?.totalCount, visits]);

    const { displayItems: displayVisits } = useStableList(visitRows, loading);
    const { armed, requestLoad, triggerLoad } = useLoadMoreControl({ hasMore, loading, onLoadMore });
    // Skeleton while warming up OR while the first real fetch is still pending.
    // When it clears, the whole list swaps in a single commit — no top-to-bottom assemble.
    const showSkeleton = warmingUp || (loading && displayVisits.length === 0);
    const hasFilter = hasMobileVisitFilters(filters);

    useEffect(() => {
        if (!hasMore) return;
        const observer = new IntersectionObserver(
            entries => {
                if (entries[0].isIntersecting) triggerLoad();
            },
            { threshold: 0.1, rootMargin: LOAD_MORE_ROOT_MARGIN }
        );
        if (observerTarget.current) observer.observe(observerTarget.current);
        return () => observer.disconnect();
    }, [hasMore, triggerLoad]);

    const kpis = useMemo(() => mobileVisitStates.map((item) => ({
        id: item.id,
        label: viewMode === "scheduled" && item.id === "cancelled" ? "Cancelled or missed" : item.label,
        value: getMobileVisitStateCount({ item, statistics, visits: visitRows }),
        color: item.color,
        icon: visitStateOptions.find(option => option.id === item.id)?.icon,
    })), [statistics, visitRows, viewMode]);
    const effectiveActiveKpi = activeKpi || 'all';

    const totalCount = countNumber(statistics?.total, visitRows.length);
    // Header count tracks the ACTIVE scope, not the raw total — "62 visits" must not sit
    // above a 3-row Cancelled-filtered list. The `count` prop is the page's real
    // visible-scope total; the per-KPI stat is the fallback honest scope count.
    const activeStateItem = mobileVisitStates.find((item) => item.id === (effectiveActiveKpi || 'all')) || mobileVisitStates[0];
    const scopedCount = activeStateItem.id === 'all'
        ? totalCount
        : getMobileVisitStateCount({ item: activeStateItem, statistics, visits: visitRows });
    const visibleCount = count === null || count === undefined ? scopedCount : countNumber(count, scopedCount);

    // Empty-state cause priority mirrors desktop: search > sheet filters > KPI > true-empty.
    // The KPI cause only fires when it is the sole narrowing scope, and recovery resets the
    // chip to All (the list itself may be non-empty under a different KPI).
    const kpiEmptyCause = Boolean(effectiveActiveKpi && effectiveActiveKpi !== 'all') && !filters?.search && !hasMobileVisitFilters(filters);
    const kpiEmptyLabel = mobileVisitStates.find((item) => item.id === effectiveActiveKpi)?.label || 'selected';
    // True-empty states distinguish facility operators from clinicians without
    // exposing access-control implementation details.
    const trueEmpty = !filters?.search && !hasMobileVisitFilters(filters) && !(effectiveActiveKpi && effectiveActiveKpi !== 'all');
    const trueEmptyHint = (isAdmin || isOrgAdmin)
        ? 'No visits are available for your facilities yet.'
        : 'No visits are linked to your name yet.';
    const handleKpiChange = (nextKpi) => onKpiChange?.(nextKpi);
    const handleOpenVisit = (visit) => onView?.(visit);
    const signal = getVisitSignal({ stats: statistics, visits: visitRows, kpiFilter: effectiveActiveKpi, loadError: errorMessage, viewMode, scopedCount: visibleCount });

    return (
        <PullToRefresh onRefresh={onRefresh}>
            <MobilePageShell
                animatePageLoad={false}
                contentClassName="relative min-h-[calc(100dvh-3rem)] overflow-hidden px-0 pb-32 pt-8 text-foreground"
            >
                
                <div data-canonical-content-frame className="relative z-10 space-y-4">
                    {/* Chrome (title + summary) is always present — no entrance motion.
                        Only DATA regions load; they scaffold with skeletons and replace
                        in place, so nothing sweeps in top-to-bottom. */}
                    <MobileHeading
                        title={showSkeleton ? (viewMode === 'scheduled' ? 'Loading appointments...' : 'Loading visits...') : signal.headline}
                        noun={viewMode === 'scheduled' ? 'appointment' : 'visit'}
                        prominent hideSummary
                        leading={<SignalEyebrow quiet label={signal.label} icon={signal.icon} className={`inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-xs font-semibold ${visitToneClass[signal.tone] || visitToneClass.muted}`}/>}
                        count={visibleCount}
                        showSkeleton={showSkeleton}
                        failedEmpty={Boolean(errorMessage) && displayVisits.length === 0}
                    />

                    <MobileKPIStrip
                        kpis={kpis}
                        activeKpi={effectiveActiveKpi || 'all'}
                        onKpiClick={handleKpiChange}
                        loading={showSkeleton}
                        wrap={false}
                        animateOnMount={false}
                    />

                    <section data-mobile-canvas-gutter className="px-4" data-testid="mobile-visits-activity-sheet">
                        {/* Flat search row (canon Apple search bar): no wrapping surface,
                            no drag-handle. The input + filter + stats controls sit directly
                            on the page over the atlas; the grouped list follows below. */}
                        <SearchRow
                            placeholder={viewMode === 'scheduled' ? 'Search ID, facility, clinician, or type...' : 'Search visits...'}
                            search={filters?.search}
                            onSearchCommit={(value) => setFilters?.((prev) => ({ ...prev, search: value }))}
                            searchTestId="mobile-visits-sheet-search"
                            entityLabel="visits"
                            onOpenFilters={onOpenFilters}
                            hasFilter={hasFilter}
                            onOpenStats={onViewAnalytics}
                            statsLabel="Open visit statistics"
                        />

                        {scheduledViewEnabled && <div className="mt-3 flex items-center justify-start">
                            <VisitSourceToggle viewMode={viewMode} onChange={onViewModeChange} surface="mobile"/>
                        </div>}
                        {/* Background-refetch feedback: placeholder data stays on screen while
                            refetching (KPI switch, search, filter, pull-to-refresh, load-more),
                            so `loading` stays false — `isFetching` is the only signal. Hidden
                            under the skeleton, which already communicates load. */}
                        <UpdatingPillRow show={isFetching && !showSkeleton} />

                        <div className="mt-3 space-y-2">
                        {selectionEnabled && (
                            <MobileSelectionBar
                                count={selectedIdSet.size}
                                onSelectAll={() => onSelectAll?.(true)}
                                onClear={() => onSelectAll?.(false)}
                            >
                                {/* Fail-closed: bulk visit outcomes have no receiver, so the
                                    bulk control is DISABLED (mirrors VisitsPage's locked bar). */}
                                <button
                                    type="button"
                                    disabled
                                    aria-label="Bulk visit changes are unavailable"
                                    title="Bulk visit changes are unavailable"
                                    className="flex h-8 w-8 items-center justify-center rounded-button bg-destructive/12 text-destructive opacity-40"
                                >
                                    <Trash2 className="h-4 w-4" />
                                </button>
                            </MobileSelectionBar>
                        )}
                        {!loading && errorMessage && displayVisits.length > 0 && (
                            <MobileVisitErrorBanner message={errorMessage} onRetry={onRetry || onRefresh} />
                        )}

                        {/* iOS-Settings grouped list (canon kit): one frosted PANEL per recency
                            bucket over the atlas; rows are transparent, separated by a slate
                            hairline — separation is fill/frost, never a stroke. Grouping is
                            render-only; the group-shaped skeleton holds the exact final layout
                            and the real list REPLACES it in place (no entrance motion). */}
                        {showSkeleton ? (
                            <SkeletonGroupList groups={2} rowsPerGroup={[3, 3]} />
                        ) : (
                            <GroupedList
                                items={displayVisits}
                                frosted={false}
                                isPinned={visit=>selectedIdSet.has(visit.id)}
                                upcomingFirst={viewMode === "scheduled"}
                                getDate={visitWhen}
                                getStatus={(visit) => getVisitStatusKey(visit?.status)}
                                renderRow={(visit) => (
                                    <MobileVisitRow
                                        visit={visit}
                                        onOpen={handleOpenVisit}
                                        selectable={selectionEnabled}
                                        selected={selectedIdSet.has(visit.id)}
                                        selectionMode={selectionMode}
                                        onToggleSelect={(it) => onSelect?.(it.id, !selectedIdSet.has(it.id))}
                                        onLongPress={(it) => onSelect?.(it.id, true)}
                                    />
                                )}
                            />
                        )}

                        <div ref={observerTarget} className="flex min-h-[64px] items-center justify-center">
                            {/* While the next page is in flight the sentinel swaps the load-more
                                button for a local spinner; the top "Updating" pill may show at the
                                same time (global signal), the spinner is the local one. */}
                            {isFetching && !showSkeleton && hasMore && displayVisits.length > 0 && <MobileListLoadingMore />}
                            {!loading && !isFetching && hasMore && <MobileListLoadMore armed={armed} onRequest={requestLoad} labelTone="plain" />}
                            {!loading && !hasMore && displayVisits.length > 0 && (
                                <MobileListEnd label="End of visits" />
                            )}
                        </div>

                        {displayVisits.length === 0 && !loading && errorMessage && (
                            <MobileListEmpty
                                icon={AlertCircle}
                                label="Visits did not load"
                                hint="Something went wrong loading visits."
                                onRecover={onRetry || onRefresh}
                                recoverLabel="Retry"
                                labelTone="plain"
                            />
                        )}

                        {displayVisits.length === 0 && !loading && !errorMessage && (
                            <MobileListEmpty
                                icon={Calendar}
                                label="No visits found"
                                reason={filters?.search ? 'search' : hasMobileVisitFilters(filters) ? 'filtered' : kpiEmptyCause ? 'filtered' : 'empty'}
                                hint={
                                    kpiEmptyCause
                                        ? `No visits in the ${kpiEmptyLabel} scope.`
                                        : trueEmpty
                                            ? trueEmptyHint
                                            : undefined
                                }
                                onRecover={
                                    filters?.search
                                        ? () => setFilters?.((prev) => ({ ...prev, search: '' }))
                                        : hasMobileVisitFilters(filters)
                                            ? () => onOpenFilters?.()
                                            : kpiEmptyCause
                                                ? () => handleKpiChange('all')
                                                : undefined
                                }
                                recoverLabel={filters?.search ? 'Clear search' : hasMobileVisitFilters(filters) ? 'Adjust filters' : kpiEmptyCause ? 'Show all visits' : undefined}
                                labelTone="plain"
                            />
                        )}
                        </div>
                    </section>
                </div>

            </MobilePageShell>
        </PullToRefresh>
    );
};

const getFacilityName = (visit) => (
    visit?.facility?.name ||
    visit?.hospital?.name ||
    visit?.hospital_name ||
    visit?.hospital ||
    (visit?.hospital_id ? 'Linked facility' : 'No facility')
);
