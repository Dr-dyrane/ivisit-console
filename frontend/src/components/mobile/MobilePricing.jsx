import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, BadgeDollarSign, LockKeyhole, Plus } from 'lucide-react';
import { Button } from '../ui/button';
import {
  MobileHeading,
  SearchRow,
  UpdatingPillRow,
  useSkeletonWarmup,
} from './canon';
import { MobileKPIStrip } from './MobileKPIStrip';
import { MobileSelectionBar } from './MobileSelectionBar';
import { PullToRefresh } from './PullToRefresh';
import { MobilePageShell } from './MobilePageShell';
import { useStableList } from './useStableList';
import { useLoadMoreControl } from './useLoadMoreControl';
import { MobilePricingAtlasLayer } from './pricing/MobilePricingAtlasLayer';
import { MobilePricingDetailSheet } from './pricing/MobilePricingDetailSheet';
import { MobilePricingList } from './pricing/MobilePricingList';
import { SignalEyebrow } from '../console/SignalPanel';
import { activePricingFacet,pricingFacetFilters,getPricingWorkspaceState,PRICING_SIGNAL_TONES } from '../pages/pricing/pricingPageModel';
import {
  getMobilePricingCounts,
  getMobilePricingGroups,
  getMobilePricingKpis,
  getMobilePricingScopeCount,
  hasMobilePricingFilters,
} from './pricing/mobilePricingModel';

// LIST grammar. The page owns a growing server window (page 1 with an expanding
// pageSize), so this component renders the complete received window directly.
// grammar:loadmore-append=PricingManagementPage owns the growing server window.

export const MobilePricing = ({
  pricing = [],
  allPricing = [],
  loading = false,
  isFetching = false,
  errorMessage = null,
  activeTab = 'all',
  setActiveTab,
  searchTerm = '',
  setSearchTerm,
  kpiFilter = 'all',
  setKpiFilter,
  onRefresh,
  onViewAnalytics, canEdit, onPriceConfirmed, onOpenAdd, onOpenFilters, filterSheetOpen,
  actionNotice = '',
  pricingProjection = null,
  hasMore = false,
  onLoadMore,
  isLoadingMore = false,
  selectionEnabled = false,
  selectedIds = [],
  onSelect,
  onSelectAll,
  onSelectRecord, activeRecordId,
}) => {
  const observerTarget = useRef(null);
  const [activeItem, setActiveItem] = useState(null);
  const selectedIdSet = useMemo(() => new Set(selectedIds || []), [selectedIds]);
  const selectionMode = selectionEnabled && selectedIdSet.size > 0;
  const counts = useMemo(() => getMobilePricingCounts({
    pricingProjection,
    allPricing,
  }), [allPricing, pricingProjection]);
  const kpis = useMemo(() => getMobilePricingKpis(counts), [counts]);
  const { displayItems, isBuffering } = useStableList(pricing, loading);
  const warmingUp = useSkeletonWarmup();
  const showLoading = warmingUp || (loading && displayItems.length === 0);
  const refetching = Boolean(isFetching);
  const hasFilter = hasMobilePricingFilters({ searchTerm, kpiFilter, activeTab });
  const facet = activePricingFacet(activeTab,kpiFilter);
  const scopeCount = getMobilePricingScopeCount(counts, facet);
  const chooseFacet = id => {const next=pricingFacetFilters(id);setActiveTab(next.family);setKpiFilter(next.kpiFilter);};
  const {signal,failedEmpty} = getPricingWorkspaceState({summary:{facetCounts:counts},totalCount:counts.all,active:facet,error:errorMessage,rowCount:displayItems.length});
  const SignalIcon = failedEmpty ? AlertTriangle : kpis.find(option=>option.id===signal.iconId)?.icon || BadgeDollarSign;
  const { armed, requestLoad, triggerLoad } = useLoadMoreControl({
    hasMore,
    loading: loading || isLoadingMore,
    onLoadMore,
  });
  const handleOpenItem = (item) => onSelectRecord ? onSelectRecord(item) : setActiveItem(item);

  useEffect(() => {
    if (!hasMore) return undefined;
    const observer = new IntersectionObserver((entries) => {
      if (entries[0].isIntersecting) triggerLoad();
    }, { threshold: 0.1, rootMargin: '120px' });
    if (observerTarget.current) observer.observe(observerTarget.current);
    return () => observer.disconnect();
  }, [hasMore, triggerLoad]);

  const groups = useMemo(
    () => getMobilePricingGroups(displayItems),
    [displayItems],
  );

  const resetFilters = () => {
    setSearchTerm('');
    setKpiFilter('all');
    setActiveTab('all');
  };

  return (
    <PullToRefresh onRefresh={onRefresh}>
      <MobilePageShell
        animatePageLoad={false}
        contentClassName="relative min-h-[calc(100dvh-3rem)] overflow-hidden px-0 pb-32 pt-8 text-foreground"
      >
        <MobilePricingAtlasLayer />
        <div data-canonical-content-frame className="relative z-10 space-y-4">
          <MobileHeading
            title={signal.headline}
            prominent hideSummary
            noun="rule"
            count={scopeCount}
            showSkeleton={showLoading}
            failedEmpty={failedEmpty}
            leading={<SignalEyebrow quiet label={signal.label} icon={SignalIcon} className={`inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-xs font-semibold ${PRICING_SIGNAL_TONES[signal.tone]||PRICING_SIGNAL_TONES.muted}`} onActivate={failedEmpty?onRefresh:facet!=='all'?()=>chooseFacet('all'):undefined} actionLabel={failedEmpty?'Retry pricing':'Show all pricing rules'}/>}
          />

          <MobileKPIStrip
            loading={showLoading}
            wrap={false}
            kpis={kpis}
            activeKpi={facet}
            onKpiClick={chooseFacet}
          />

          <section data-mobile-canvas-gutter className="px-4">
            <SearchRow
              placeholder="Search pricing..."
              search={searchTerm}
              onSearchCommit={setSearchTerm}
              entityLabel="pricing"
              onOpenStats={onViewAnalytics}
              onOpenFilters={onOpenFilters} filterSheetOpen={filterSheetOpen} hasFilter={hasFilter}
              scopeControl={canEdit&&onOpenAdd?<Button variant="navbar" size="icon" aria-label="Add price" title="Add price" onClick={()=>onOpenAdd()}><Plus className="h-4 w-4"/></Button>:null}
              statsLabel="Open analytics"
            />
            <UpdatingPillRow show={(refetching || isBuffering) && !showLoading} />

            {selectionEnabled && (
              <MobileSelectionBar
                count={selectedIdSet.size}
                onSelectAll={() => onSelectAll?.(true)}
                onClear={() => onSelectAll?.(false)}
              >
                <button
                  type="button"
                  disabled
                  aria-label="Bulk price changes are unavailable"
                  title="Bulk price changes are unavailable"
                  className="flex h-8 items-center gap-1 rounded-button bg-foreground/[0.05] px-2 text-[11px] font-semibold text-muted-foreground opacity-50 dark:bg-white/[0.06]"
                >
                  <LockKeyhole className="h-3.5 w-3.5" />
                  Locked
                </button>
              </MobileSelectionBar>
            )}

            {actionNotice && (
              <p
                role="status"
                aria-live="polite"
                className="mt-3 rounded-inner bg-muted/20 px-4 py-3 text-xs text-muted-foreground"
              >
                {actionNotice}
              </p>
            )}

            {errorMessage && displayItems.length > 0 && (
              <div className="mt-3 rounded-card bg-amber-500/10 p-4 text-amber-800 dark:text-amber-200">
                <p className="text-sm font-semibold">Pricing did not refresh</p>
                <p className="mt-1 text-xs opacity-80">
                  Showing the last loaded pricing rules.
                </p>
                <button
                  type="button"
                  onClick={onRefresh}
                  className="mt-3 h-9 rounded-inner bg-amber-500/10 px-4 text-xs font-semibold active:scale-[0.96]"
                >
                  Try again
                </button>
              </div>
            )}

            <MobilePricingList
              groups={groups}
              showLoading={showLoading}
              selectionEnabled={selectionEnabled}
              selectedIdSet={selectedIdSet}
              selectionMode={selectionMode}
              onSelect={onSelect}
              onOpen={handleOpenItem}
              activeRecordId={activeRecordId} inlineDetail={Boolean(onSelectRecord)}
              observerTarget={observerTarget}
              isLoadingMore={isLoadingMore}
              displayItems={displayItems}
              loading={loading}
              hasMore={hasMore}
              armed={armed}
              requestLoad={requestLoad}
              errorMessage={errorMessage}
              searchTerm={searchTerm}
              hasFilter={hasFilter}
              onRefresh={onRefresh}
              onResetFilters={resetFilters}
            />
          </section>
        </div>

        {!onSelectRecord && <MobilePricingDetailSheet
          activeItem={pricing.find(row=>row.id===activeItem?.id)||activeItem}
          canEdit={canEdit} onPriceConfirmed={onPriceConfirmed}
          onClose={() => setActiveItem(null)}
        />}
      </MobilePageShell>
    </PullToRefresh>
  );
};

export { MobilePricingDetailSheet } from './pricing/MobilePricingDetailSheet';
export { MobilePricingList } from './pricing/MobilePricingList';
