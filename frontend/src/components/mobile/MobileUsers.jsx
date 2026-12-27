import React, { useMemo, useEffect, useRef } from 'react';
import {
    Users,
    Stethoscope,
    Ambulance,
    Shield,
    ShieldCheck,
    UserRound,
    User,
    Trash2,
    RefreshCw, Plus, X, Check
} from 'lucide-react';
// LIST-type page, DIRECTORY expression (MOBILE_DESIGN_SYSTEM §5) — rebuilt to canon
// 2026-07-10 following the desktop admission (Users Phase B/C). Off the billboard +
// metric-rail + MobileMetricRow onto the canon grouped panel. Phase A's server-projection
// (getUserPageStats) supplies EXACT scoped counts, so the KPI strip renders MEASURED
// stats — the "mobile metric blocker" (loaded-row visible/source-pending hedge) is closed.
// INVARIANT (Users != Doctors): create/invite/delete stay INTENTIONALLY fail-closed —
// the sheet delete is gated off (canDelete={false}) and the bulk bar carries a DISABLED
// locked control, never a live mutation. Blur ban: GroupPanel/SkeletonGroupPanel and the
// selection bar render frosted={false} (UsersPage.contract forbids the frosted blur on
// Users surfaces).
import { SearchRow, useSkeletonWarmup, UpdatingPillRow, MobileHeading, OverviewGroup, MobileListRow, SkeletonGroupPanel } from './canon';
import { MobileKPIStrip } from './MobileKPIStrip';
import { Button } from '../ui/button';
import { getUserInitials } from '../pages/users/usersPageModel';
import { MobileSelectionBar } from './MobileSelectionBar';
import { PullToRefresh } from './PullToRefresh';
import { MobilePageShell } from './MobilePageShell';
import { MobileListEnd, MobileListEmpty, MobileListLoadMore, MobileListLoadingMore } from './MobileListStates';
import { useStableList } from './useStableList';
import { useLoadMoreControl } from './useLoadMoreControl';
import { formatRelativeTime } from '../../utils/activityUtils';
import { resolveAdaptiveGroups } from '../../utils/adaptiveGrouping';

const metricValue = (value, fallback = 0) => {
    const numericValue = Number(value);
    return Number.isFinite(numericValue) ? numericValue : fallback;
};

// Users is a directory (no modelled lifecycle): role is a categorical facet.
const roleLabel = (role) => {
    const text = String(role || 'patient').replace(/_/g, ' ');
    return text.charAt(0).toUpperCase() + text.slice(1);
};

// A provider's SUB-PERSONA is its data (provider_type): a driver/paramedic reads as a
// RESPONDER (ambulance), a doctor as a CLINICIAN (stethoscope). Never a single "provider"
// avatar for both — persona-pass rule: derive the sub-persona from provider_type, never
// schema-first. (Users reads profiles.provider_type, which the Doctors `doctors` table lacks.)
const AMBULANCE_TYPES = new Set(['driver', 'paramedic', 'ambulance', 'ambulance_service']);
const isResponder = (providerType) => AMBULANCE_TYPES.has(String(providerType || '').toLowerCase());

// The row/sheet facet: the provider SUB-TYPE where present (Driver / Doctor / Paramedic),
// else the role. So a driver reads "Driver", never the generic "Provider".
const personaLabel = (role, providerType) => (
    role === 'provider' && providerType ? roleLabel(providerType) : roleLabel(role)
);

const personaIcon = (role, providerType) => {
    if (role === 'provider') return isResponder(providerType) ? Ambulance : Stethoscope;
    return (role === 'admin' || role === 'org_admin') ? Shield : role === 'patient' ? UserRound : User;
};

// Persona-tinted orb (literal hues — the semantic tokens collapse to brand red). Responder
// (cyan) vs clinician (amber) are visibly distinct; org roles sky, patient muted.
const personaOrbClass = (role, providerType) => {
    if (role === 'provider') {
        return isResponder(providerType)
            ? 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300'
            : 'bg-amber-500/12 text-amber-700 dark:text-amber-300';
    }
    return (role === 'admin' || role === 'org_admin')
        ? 'bg-sky-500/12 text-sky-700 dark:text-sky-300'
        : 'bg-muted/40 text-muted-foreground';
};

// Atlas stage (donor recipe: MobileDoctorsAtlasLayer; ambient brand tint is sanctioned
// expression, Lesson 18).
const MobileUsersAtlasLayer = () => (
    <div className="pointer-events-none absolute inset-0 overflow-hidden bg-background console-atlas-ground">
        <div
            className="absolute inset-0 opacity-[0.28] dark:opacity-[0.22]"
            style={{
                backgroundImage:
                    'linear-gradient(118deg, transparent 0 46%, hsl(var(--foreground) / 0.055) 46% 49%, transparent 49%), linear-gradient(32deg, transparent 0 42%, hsl(var(--foreground) / 0.045) 42% 45%, transparent 45%), linear-gradient(154deg, transparent 0 64%, hsl(var(--primary) / 0.07) 64% 67%, transparent 67%)',
                backgroundSize: '250px 178px, 330px 236px, 410px 276px',
                backgroundPosition: '18px 10px, -72px 48px, 16% 38%',
            }}
        />
        <div
            className="absolute inset-0"
            style={{
                background:
                    'radial-gradient(circle at 20% 32%, hsl(var(--primary) / 0.10), transparent 28%), radial-gradient(circle at 82% 62%, hsl(var(--foreground) / 0.055), transparent 26%), linear-gradient(180deg, hsl(var(--background) / 0.18), hsl(var(--background)) 92%)',
            }}
        />
    </div>
);

const hasActiveUserFilters = (filters = {}) => Boolean(
    filters?.search ||
    (filters?.kpiFilter && filters.kpiFilter !== 'all') ||
    filters?.created_at?.start ||
    filters?.created_at?.end
);

/**
 * MobileUsers — the user directory on the canon LIST grammar. Server-owned search/KPI
 * (the page refetches); this component renders + the delete path stays fail-closed.
 */
export const MobileUsers = ({
    users,
    loading,
    statistics,
    exactCount,
    onInvite,
    statisticsError = null,
    filters,
    setFilters,
    onView,
    onEdit,
    onDelete,
    onRefresh,
    onViewAnalytics,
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
    canDelete = false
}) => {
    const observerTarget = useRef(null);
    const canManage = Boolean(isAdmin || isOrgAdmin);
    const refetching = isFetching || false;

    // NOTE: the dock FAB is "Add user" (the page's primary action), NOT a filter — the
    // SearchRow below already renders the in-page filter trigger via onOpenFilters, so a
    // filter FAB would duplicate it. No 'openUsersFilter' listener is needed here.
    const sourceUsers = useMemo(() => (Array.isArray(users) ? users : []), [users]);

    const { armed, requestLoad, triggerLoad } = useLoadMoreControl({ hasMore, loading, onLoadMore });

    useEffect(() => {
        if (!hasMore) return;
        const observer = new IntersectionObserver(
            entries => {
                if (entries[0].isIntersecting) triggerLoad();
            },
            { threshold: 0.1, rootMargin: '120px' }
        );
        if (observerTarget.current) observer.observe(observerTarget.current);
        return () => observer.disconnect();
    }, [hasMore, triggerLoad]);

    // Load-more ACCUMULATES (id-keyed store): the page query is WINDOWED (offset =
    // paginationRange.start), so each page REPLACES `users`; this stitches windows into the
    // growing list. Scope change (search/kpi/date) resets; same-scope non-empty appends;
    // same-scope settled-empty clears (kills placeholder poisoning).
    const filterSignature = JSON.stringify({
        search: filters?.search || '',
        kpi: filters?.kpiFilter || 'all',
        date: filters?.created_at || null,
    });
    const accumulatorRef = useRef({ signature: null, order: [], byId: new Map(), lastSource: null });
    const userRows = useMemo(() => {
        const store = accumulatorRef.current;
        const reset = () => { store.order = []; store.byId = new Map(); };
        const absorb = (row) => {
            const id = row?.id;
            if (id === null || id === undefined) return;
            if (!store.byId.has(id)) store.order.push(id);
            store.byId.set(id, row);
        };
        if (store.signature !== filterSignature) {
            store.signature = filterSignature;
            store.lastSource = sourceUsers;
            reset();
            sourceUsers.forEach(absorb);
        } else if (store.lastSource !== sourceUsers) {
            store.lastSource = sourceUsers;
            if (sourceUsers.length === 0) reset();
            else sourceUsers.forEach(absorb);
        }
        return store.order.map((id) => store.byId.get(id));
    }, [sourceUsers, filterSignature]);

    const { displayItems: displayUsers, isBuffering } = useStableList(userRows, loading);
    const warmingUp = useSkeletonWarmup();
    const showTopSectionLoading = warmingUp || (loading && displayUsers.length === 0);

    // MEASURED, server-scoped counts (Phase A getUserPageStats) — a role partition, exactly
    // the desktop KPI axis. No loaded-row "visible/source-pending" hedge: the projection is
    // proved, so the strip shows real totals while the active chip narrows the list.
    const statisticsUnavailable = Boolean(statisticsError || errorMessage);
    const userKPIs = statisticsUnavailable || !statistics ? [] : [
        { id: 'all', label: 'All', value: metricValue(statistics?.total, sourceUsers.length), color: 'hsl(var(--muted-foreground))' },
        { id: 'provider', label: 'Providers', value: metricValue(statistics?.provider, 0), color: 'hsl(38 92% 50%)' },
        { id: 'org_admin', label: 'Org admins', value: metricValue(statistics?.org_admin, 0), color: 'hsl(199 89% 48%)' },
        { id: 'patient', label: 'Patients', value: metricValue(statistics?.patient, 0), color: 'hsl(var(--muted-foreground))' },
    ];

    // Count integrity (§5): the heading tracks the ACTIVE KPI scope, never the raw total.
    const activeKpi = filters?.kpiFilter || 'all';
    const scopeCount = !errorMessage && Number.isFinite(exactCount) ? exactCount : null;

    const hasFilter = hasActiveUserFilters(filters);

    // Selection: gated to managers. Users delete is fail-closed (identity authority
    // unproved), so the bar carries a DISABLED locked control — the selection mechanism
    // mirrors desktop, the destructive write never fires.
    const selectionActive = selectionEnabled && canManage && Boolean(onSelect);
    const selectedIdSet = useMemo(() => new Set(selectedIds || []), [selectedIds]);
    const selectionMode = selectionActive && selectedIdSet.size > 0;

    // Adaptive, DATA-DRIVEN grouping: ROLE is the directory's mental axis, but on a
    // provider-heavy tenant one role can exceed the scorer's 85% share cap, so it falls to
    // coarse join-recency (always buckets). Decided per-render from the actual rows.
    const { groups: userGroups } = useMemo(() => resolveAdaptiveGroups(displayUsers, [
        { key: 'role', assign: (u) => u.role || 'patient', labelFor: (k) => roleLabel(k), orphanLabel: 'Other' },
        { type: 'coarse-recency', key: 'joined', getDate: (u) => u.created_at },
    ]), [displayUsers]);

    const renderUserRow = (user) => {
        const role = user.role || 'patient';
        const providerType = user.providerType || user.provider_type;
        const verified = Boolean(user.bvn_verified);
        return (
            <MobileListRow
                item={user}
                dataAttr="data-mobile-user-row"
                onOpen={onView}
                ariaLabel={`${user.full_name || user.username || 'Unknown user'}, ${personaLabel(role, providerType)}`}
                orbClass={personaOrbClass(role, providerType)}
                avatarUrl={(user.avatar_url||user.image_uri||undefined)} avatarInitials={getUserInitials(user.full_name||user.username)}
                title={user.full_name || user.username || 'Unknown User'}
                meta={[personaLabel(role, providerType),user.organization_name].filter(Boolean).join(' · ')}
                trailing={user.created_at ? <span className="text-xs font-normal text-muted-foreground">{formatRelativeTime(user.created_at)}</span>:null}
                compactTrailing showStatusRail={false}
                orbMarker={{status:verified?'verified':'unverified',label:verified?'Verified':'Unverified',className:verified?'bg-emerald-500/15 text-emerald-700 dark:text-emerald-200':'bg-muted text-muted-foreground',icon:verified?<Check size={11}/>:<X size={11}/>}}
                selectable={selectionActive}
                selected={selectedIdSet.has(user.id)}
                selectionMode={selectionMode}
                onToggleSelect={(it) => onSelect?.(it.id, !selectedIdSet.has(it.id))}
                onLongPress={(it) => onSelect?.(it.id, true)}
            />
        );
    };

    return (
        <PullToRefresh onRefresh={onRefresh}>
            <MobilePageShell
                animatePageLoad={false}
                contentClassName="relative min-h-[calc(100dvh-3rem)] overflow-hidden px-0 pb-32 pt-8 text-foreground"
            >
                <MobileUsersAtlasLayer />
                <div className="relative z-10 space-y-3">
                    <MobileHeading
                        title="Users"
                        noun="user"
                        count={scopeCount}
                        showSkeleton={showTopSectionLoading}
                        failedEmpty={Boolean(errorMessage) && displayUsers.length === 0}
                        summary={statisticsError
                            ? 'User totals unavailable'
                            : errorMessage && displayUsers.length > 0
                                ? 'Showing saved users'
                                : null}
                    />

                    {statisticsError ? (
                        <section className="px-4" data-testid="mobile-users-statistics-degraded-state">
                            <div role="status" className="flex items-center justify-between gap-3 rounded-inner bg-amber-500/10 px-4 py-3 text-amber-900 dark:text-amber-100">
                                <div className="flex min-w-0 items-center gap-3">
                                    <Shield className="h-5 w-5 shrink-0" />
                                    <div className="min-w-0">
                                        <p className="text-sm font-semibold">Exact totals unavailable</p>
                                        <p className="mt-0.5 text-xs opacity-75">{statisticsError}</p>
                                    </div>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => onRetry?.()}
                                    disabled={isFetching}
                                    aria-busy={isFetching}
                                    className="flex h-9 shrink-0 items-center rounded-button bg-background/60 px-3 text-xs font-semibold text-foreground disabled:opacity-55"
                                >
                                    <RefreshCw className={`mr-2 h-3.5 w-3.5 ${isFetching ? 'animate-spin' : ''}`} />
                                    Retry
                                </button>
                            </div>
                        </section>
                    ) : !errorMessage ? (
                        <MobileKPIStrip
                            loading={showTopSectionLoading}
                            kpis={userKPIs}
                            activeKpi={activeKpi}
                            onKpiClick={(id) => setFilters(prev => ({ ...prev, kpiFilter: id }))}
                        />
                    ) : null}

                    <section className="px-4">
                        <SearchRow
                            placeholder="Search users..."
                            search={filters?.search || ''}
                            onSearchCommit={(value) => setFilters(prev => ({ ...prev, search: value }))}
                            entityLabel="users"
                            scopeControl={onInvite?<Button variant="navbar" size="icon" aria-label="Invite user" title="Invite user" onClick={onInvite}><Plus className="h-4 w-4"/></Button>:null}
                            onOpenFilters={onOpenFilters}
                            filterSheetOpen={filterSheetOpen}
                            hasFilter={hasFilter}
                            onOpenStats={canManage ? onViewAnalytics : null}
                            statsOpen={analyticsOpen}
                            statsLabel="Open user analytics"
                        />

                        <UpdatingPillRow show={(refetching || isBuffering) && !showTopSectionLoading} />

                        <div className="mt-3 space-y-2">
                            {selectionActive && (
                                <MobileSelectionBar
                                    count={selectedIdSet.size}
                                    onSelectAll={() => onSelectAll?.(true)}
                                    onClear={() => onSelectAll?.(false)}
                                    frosted={false}
                                >
                                    {/* Fail-closed: user deletion has no proved identity receiver, so the
                                        bulk control is DISABLED (mirrors the desktop BulkActionBar). */}
                                    <button
                                        type="button"
                                        disabled
                                        aria-label="User deletion is locked until identity authority is verified"
                                        title="User deletion is locked until identity authority is verified"
                                        className="flex h-8 w-8 items-center justify-center rounded-button bg-destructive/12 text-destructive opacity-40"
                                    >
                                        <Trash2 className="h-4 w-4" />
                                    </button>
                                </MobileSelectionBar>
                            )}

                            {errorMessage && displayUsers.length > 0 && (
                                <div
                                    className="rounded-card bg-destructive/10 p-4 text-destructive"
                                    data-testid="mobile-users-degraded-state"
                                >
                                    <p className="text-sm font-semibold">Users did not refresh</p>
                                    <p className="mt-1 text-xs text-destructive/75">Showing the last loaded user rows.</p>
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

                            {/* Group-shaped skeleton (§5.2). frosted={false} — Users bans the frosted blur. */}
                            {showTopSectionLoading ? (
                                <SkeletonGroupPanel rows={6} frosted={false} />
                            ) : (
                                <div className="space-y-[18px]">
                                    {userGroups.map((group) => (
                                        <OverviewGroup key={group.key} label={group.label} count={group.items.length} items={group.items} frosted={false} hairlineInset={62} isPinned={user=>selectedIdSet.has(user.id)} render={user=>(renderUserRow(user))}/>
                                    ))}
                                </div>
                            )}

                            <div ref={observerTarget} className="min-h-[64px] flex flex-col items-center justify-center gap-2">
                                {refetching && !showTopSectionLoading && hasMore && displayUsers.length > 0 && <MobileListLoadingMore />}
                                {!loading && !refetching && hasMore && <MobileListLoadMore armed={armed} onRequest={requestLoad} labelTone="plain" />}
                                {!loading && !hasMore && displayUsers.length > 0 && <MobileListEnd label="End of user list" />}
                            </div>

                            {displayUsers.length === 0 && !loading && !showTopSectionLoading && (
                                <MobileListEmpty
                                    icon={Users}
                                    label={errorMessage ? 'Users did not load' : 'No users found'}
                                    reason={filters?.search ? 'search' : hasFilter ? 'filtered' : 'empty'}
                                    hint={errorMessage
                                        ? 'Try again before treating the directory as empty.'
                                        : filters?.search
                                            ? `No users match "${filters.search}".`
                                            : hasFilter
                                                ? 'Try clearing filters to see the full directory.'
                                                : 'Users will appear here once registered.'}
                                    onRecover={!errorMessage && (filters?.search || hasFilter)
                                        ? () => setFilters(prev => ({ ...prev, search: '', kpiFilter: 'all' }))
                                        : undefined}
                                    recoverLabel={!errorMessage && filters?.search ? 'Clear Search' : !errorMessage && hasFilter ? 'Reset Filters' : undefined}
                                    labelTone="plain"
                                />
                            )}
                        </div>
                    </section>
                </div>

                {/* Tap-opened record detail bottom sheet. Users is a directory (no lifecycle),
                    so NO VitalTrack; role is the eyebrow facet, verification the pill. */}
            </MobilePageShell>
        </PullToRefresh>
    );
};
