import React from 'react';
import { Building2, Check, Clock3, CheckCircle, Loader2, Shield, X } from 'lucide-react';
import {
  OverviewGroup,
  MobileHeading,
  MobileListRow,
  SearchRow,
  SkeletonGroupPanel,
  UpdatingPillRow,
  useSkeletonWarmup,
} from './canon';
import { MobileKPIStrip } from './MobileKPIStrip';
import { PullToRefresh } from './PullToRefresh';
import { MobilePageShell } from './MobilePageShell';
import { SignalEyebrow } from '../console/SignalPanel';
import { APPROVAL_TONE_CLASS, getApprovalSignal } from '../pages/verification/approvalPresentation';
import { PaginationControls } from '../ui/PaginationControls';
import { MobileListEmpty } from './MobileListStates';
import { resolveVital } from '../../constants/vitalTracks';
import { formatRelativeTime } from '../../utils/activityUtils';
import { getApprovalProjection } from '../pages/verification/verificationQueueModel';
import {
  facilityOrbClass,
  isPendingItem,
  itemStatusKey,
  providerPersonaLabel,
  providerPersonaOrb,
  tokenLabel,
} from './verification/mobileVerificationModel';
import { useMobileVerificationController } from './verification/useMobileVerificationController';
import {
  getMobileProviderPersonaIcon,
  MobileVerificationDetailSheet,
} from './verification/MobileVerificationDetailSheet';

export { approveProvidersSequentially } from './verification/mobileVerificationModel';

const MobileVerificationAtlasLayer = () => (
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

export const MobileVerification = ({
  retirementEntry = null,
  queueType = 'providers',
  setQueueType,
  providerQueueAvailable = true,
  providers = [],
  organizations = [],
  loading = false,
  stats,
  orgStats,
  filters,
  setFilters,
  onViewProvider,
  onVerifyProvider,
  onVerifyOrganization,
  canApprove = false,
  onRefresh,
  onOpenFilters,
  filterSheetOpen = false,
  analyticsOpen = false,
  onViewAnalytics,
  isFetching = false,
  selectedIds = [],
  onSelect,
  onSelectAll,
  loadError,
  pagination,
  onSelectRecord,
  activeRecordId,
  canReview = true,
}) => {
  const warmingUp = useSkeletonWarmup();
  const controller = useMobileVerificationController({
    queueType,
    providers,
    organizations,
    loading,
    stats,
    orgStats,
    filters,
    setFilters,
    canApprove,
    isFetching,
    selectedIds,
    onSelect,
    onSelectAll,
    onVerifyProvider,
    warmingUp,
    allowFacilitySelection: Boolean(onSelectRecord),
  });

  const {
    activeItem,
    activeStats,
    setActiveItem,
    activeStatus,
    bulkApprove,
    bulkApproving,
    bulkProgress,
    displayItems,
    groups,
    hasFilter,
    isBuffering,
    kpis,
    refetching,
    scopeCount,
    selectedIdSet,
    selectionEnabled,
    selectionMode,
    showTopSectionLoading,
  } = controller;

  const failedEmpty = Boolean(loadError) && !displayItems.length;
  const signal = getApprovalSignal({queueType, activeStats: {...activeStats, approved: queueType === 'providers' ? activeStats?.approved : activeStats?.verified}, activeId: activeStatus, loadError, hasAny: !!displayItems.length});
  const SignalIcon = signal.icon;
  const renderRow = (item) => {
    const statusKey = itemStatusKey(item, queueType);
    const pending = isPendingItem(item, queueType);
    const isProviders = queueType === 'providers';
    const projection = getApprovalProjection(item, queueType);
    const title = projection.primary;
    const facet = isProviders ? providerPersonaLabel(item.provider_type) : tokenLabel(item.type, 'facility');
    const rawTime = item.created_at;
    const stamp = rawTime && !Number.isNaN(new Date(rawTime).getTime()) ? formatRelativeTime(rawTime) : null;
    const state = resolveVital('verification', statusKey).pill;
    const Marker = pending ? Clock3 : statusKey === 'rejected' ? X : Check;

    return (
      <MobileListRow
        item={item}
        dataAttr="data-mobile-approval-row"
        onOpen={onSelectRecord || setActiveItem}
        ariaLabel={`${title}, ${pending ? 'pending' : statusKey}`}
        orbClass={isProviders ? providerPersonaOrb(item.provider_type) : facilityOrbClass(statusKey)}
        icon={isProviders ? getMobileProviderPersonaIcon(item.provider_type) : Building2}
        title={title}
        meta={[facet,stamp].filter(Boolean).join(' · ')}
        fadeOverflow
        roomy
        showStatusRail={false}
        orbMarker={{status:statusKey,label:state.label,className:facilityOrbClass(statusKey),icon:<Marker size={11} strokeWidth={2.7}/>}}
        selectable={selectionEnabled}
        selected={selectedIdSet.has(item.id)}
        current={item.id===activeRecordId}
        selectionMode={selectionMode}
        onToggleSelect={(selectedItem) => {
          if (!bulkApproving) onSelect?.(selectedItem.id, !selectedIdSet.has(selectedItem.id));
        }}
        onLongPress={(selectedItem) => {
          if (!bulkApproving) onSelect?.(selectedItem.id, true);
        }}
      />
    );
  };

  return (
    <PullToRefresh onRefresh={onRefresh}>
      <MobilePageShell
        animatePageLoad={false}
        contentClassName="relative min-h-[calc(100dvh-3rem)] overflow-hidden px-0 pb-32 pt-8 text-foreground"
      >
        <MobileVerificationAtlasLayer />
        <div data-canonical-content-frame className="relative z-10 space-y-4">
          <MobileHeading
            title={signal.headline}
            prominent hideSummary
            leading={<SignalEyebrow quiet label={signal.label} icon={SignalIcon} className={`inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-xs font-semibold ${APPROVAL_TONE_CLASS[signal.tone] || APPROVAL_TONE_CLASS.muted}`} onActivate={failedEmpty ? onRefresh : activeStatus !== 'all' ? () => setFilters(current => ({...current,status:'all'})) : undefined} actionLabel={failedEmpty ? 'Retry approvals' : 'Show all approvals'}/>}
            noun={queueType === 'providers' ? 'application' : 'facility'}
            count={scopeCount}
            summary={scopeCount === '—' ? 'Approval totals unavailable' : null}
            showSkeleton={showTopSectionLoading}
            failedEmpty={failedEmpty}
          />

          <MobileKPIStrip
            loading={showTopSectionLoading}
            wrap={false}
            kpis={kpis}
            activeKpi={activeStatus}
            onKpiClick={(id) => setFilters((current) => ({ ...current, status: id }))}
          />

          {providerQueueAvailable && <div className="px-4">
            <div className="flex rounded-inner bg-foreground/[0.05] p-1 dark:bg-white/[0.06]">
              {[
                { id: 'providers', label: 'Providers' },
                { id: 'organizations', label: 'Facilities' },
              ].filter(tab => providerQueueAvailable || tab.id !== 'providers').map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    if (queueType !== tab.id) onSelectAll?.(false);
                    setQueueType(tab.id);
                  }}
                  aria-pressed={queueType === tab.id}
                  className={`flex-1 rounded-button py-2 text-[13px] font-semibold transition-all active:scale-[0.97] ${queueType === tab.id ? 'bg-background text-foreground shadow-sm dark:bg-white/[0.10]' : 'text-muted-foreground'}`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>}
          {retirementEntry&&<div className="px-4">{retirementEntry}</div>}
          <section data-mobile-canvas-gutter className="px-4">
            <SearchRow
              placeholder={`Search ${queueType === 'providers' ? 'providers' : 'facilities'}...`}
              search={filters?.search || ''}
              onSearchCommit={(value) => setFilters((current) => ({ ...current, search: value }))}
              entityLabel={queueType === 'providers' ? 'providers' : 'facilities'}
              onOpenFilters={onOpenFilters}
              filterSheetOpen={filterSheetOpen}
              hasFilter={hasFilter}
              onOpenStats={onViewAnalytics}
              statsOpen={analyticsOpen}
              statsLabel="Open approval analytics"
            />

            {loadError && <div role="alert" className="mt-3 rounded-card surface-control px-4 py-3 text-sm text-muted-foreground"><p>{loadError}</p><button type="button" onClick={onRefresh} className="mt-2 text-foreground font-semibold">Retry</button></div>}
            <UpdatingPillRow show={(refetching || isBuffering) && !showTopSectionLoading} />

            <div className="mt-3 space-y-2">
              {selectionMode && onSelectRecord && <button type="button" onClick={() => onSelectAll?.(true)} className="mt-2 text-xs font-semibold text-muted-foreground">Select all shown</button>}
              {selectionMode && !onSelectRecord && (
                <div
                  className="sticky top-2 z-30 flex items-center gap-2 rounded-inner bg-background/85 px-3 py-2 shadow-sm backdrop-blur-xl"
                  aria-busy={bulkApproving}
                >
                  <span className="text-[13px] font-semibold text-foreground tabular-nums">{selectedIdSet.size} selected</span>
                  <button
                    type="button"
                    onClick={() => onSelectAll?.(true)}
                    disabled={bulkApproving}
                    className="text-[12px] font-semibold text-muted-foreground transition-transform active:scale-95 disabled:cursor-wait disabled:opacity-50"
                  >
                    Select all
                  </button>
                  <div className="ml-auto flex items-center gap-2">
                    <button
                      type="button"
                      onClick={bulkApprove}
                      disabled={bulkApproving}
                      aria-busy={bulkApproving}
                      className="flex h-8 min-w-[7.75rem] items-center justify-center gap-1.5 rounded-button bg-emerald-500/12 px-3 text-[12px] font-semibold text-emerald-700 transition-transform active:scale-95 disabled:cursor-wait disabled:opacity-70 dark:text-emerald-300"
                    >
                      {bulkApproving
                        ? <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        : <CheckCircle className="h-3.5 w-3.5" />}
                      <span aria-live="polite">
                        {bulkApproving
                          ? `Approving ${bulkProgress.completed}/${bulkProgress.total}`
                          : `Approve ${selectedIdSet.size}`}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSelectAll?.(false)}
                      disabled={bulkApproving}
                      aria-label="Clear selection"
                      className="flex h-8 w-8 items-center justify-center rounded-button bg-foreground/[0.05] text-muted-foreground transition-transform active:scale-95 disabled:cursor-wait disabled:opacity-50 dark:bg-white/[0.06]"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}

              {showTopSectionLoading ? (
                <SkeletonGroupPanel rows={6} />
              ) : (
                <div className="space-y-[18px]">
                  {groups.map((group) => (
                    <OverviewGroup key={group.key} label={group.label} count={group.items.length} items={group.items} frosted hairlineInset={62} isPinned={item=>item.id===(activeRecordId || activeItem?.id)||selectedIdSet.has(item.id)} render={item=>(renderRow(item))}/>
                  ))}
                </div>
              )}

              {displayItems.length === 0 && !showTopSectionLoading && !loading && !loadError && (
                <MobileListEmpty
                  icon={Shield}
                  label={canReview ? (queueType === "providers" ? "No provider applications" : "No facility applications") : "Access restricted"}
                  reason={filters?.search ? 'search' : hasFilter ? 'filtered' : 'empty'}
                  hint={filters?.search
                    ? `No ${queueType === 'providers' ? 'providers' : 'facilities'} match "${filters.search}".`
                    : hasFilter
                      ? 'Try clearing status filters to recover queue visibility.'
                      : canReview
                        ? 'New verification items will appear here as they arrive.'
                        : 'Approval items are not visible for this role.'}
                  onRecover={hasFilter
                    ? () => setFilters((current) => ({ ...current, search: '', status: 'all' }))
                    : undefined}
                  recoverLabel={filters?.search ? 'Clear Search' : hasFilter ? 'Reset Filters' : undefined}
                  labelTone="plain"
                />
              )}
            </div>
            {pagination?.totalPages > 1 && <PaginationControls currentPage={pagination.currentPage} totalPages={pagination.totalPages} onPrevPage={pagination.prevPage} onNextPage={pagination.nextPage} hasPrevPage={pagination.hasPrevPage} hasNextPage={pagination.hasNextPage} loading={loading}/>}
          </section>
        </div>

        <MobileVerificationDetailSheet
          activeItem={activeItem}
          setActiveItem={setActiveItem}
          queueType={queueType}
          canApprove={canApprove}
          onViewProvider={onViewProvider}
          onVerifyProvider={onVerifyProvider}
          onVerifyOrganization={onVerifyOrganization}
        />
      </MobilePageShell>
    </PullToRefresh>
  );
};
