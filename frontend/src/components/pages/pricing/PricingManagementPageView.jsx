import React,{useEffect,useState} from 'react';
import {FilterSheet} from '../../common/FilterSheet';
import {activePricingFacet,pricingFacetFilters} from './pricingPageModel';
import {getMobilePricingKpis} from '../../mobile/pricing/mobilePricingModel';
import { LockKeyhole } from 'lucide-react';
import { MobilePricing } from '../../mobile/MobilePricing';
import { CanonicalDirectoryLayout } from '../../tablet/CanonicalDirectoryLayout';
import { PricingStatisticsSheet } from '../../mobile/pricing/PricingStatisticsSheet';
import { BulkActionBar } from '../../common/BulkActionBar';
import { SEOHead } from '../../common/SEOHead';
import { Button } from '../../ui/button';
import { PricingDesktopWorkspace } from './PricingDesktopWorkspace';
import { PricingDetailRail } from './PricingDetailRail';

export const PricingManagementPageView = ({ controller, chrome, isPhone, isTablet, onPriceConfirmed, onOpenAdd }) => {
  const {
    actionNotice,
    activeTab,
    analyticsModalOpen,
    canSelectPricing,
    desktopFilters,
    fetchPricing,
    focusedPrice,
    handleMobileLoadMore,
    handleOpenPricingStats,
    handleSort,
    initialLoading,
    isFetching,
    kpiFilter,
    loadError,
    mobileIsFetching,
    mobileLoadingMore,
    paginatedPricing,
    pagination,
    pricing,
    pricingAnalytics,
    pricingProjection,
    pricingSummary,
    pricingTotalCount,
    searchTerm,
    selection,
    setActiveTab,
    setAnalyticsModalOpen,
    setDesktopFilters,
    setFocused,
    setKpiFilter,
    setSearchTerm,
    sortConfig,
  } = controller;

  // Carry only an explicit selection across compact presentation changes.
  // Resolve it against the current page so a changed scope cannot revive stale details.
  const [compactId, setCompactId] = useState(null);
  const compactPrice = (isPhone || isTablet) && compactId
    ? paginatedPricing?.find(row => row.id === compactId) : null;
  useEffect(() => {
    if (compactId && !compactPrice) setCompactId(null);
  }, [compactId, compactPrice]);
  const [filterOpen,setFilterOpen]=useState(false);
  useEffect(()=>{
    const open=()=>setFilterOpen(true);
    window.addEventListener("openPricingFilters",open);
    return ()=>window.removeEventListener("openPricingFilters",open);
  },[]);
  const filter=<FilterSheet isOpen={filterOpen} onOpenChange={setFilterOpen} filterSchema={[{key:'facet',type:'select',label:'Show',options:getMobilePricingKpis({}).map(({id,label,color,icon,tone})=>({value:id,label:id==='all'?'All rules':label,color,icon,tone}))}]} initialValues={{search:searchTerm,facet:activePricingFacet(activeTab,kpiFilter)}} resetValues={{search:searchTerm,facet:'all'}} resetLabel="Clear" onApply={next=>setDesktopFilters({search:next.search,...pricingFacetFilters(next.facet)})} workflowPresentation isMobile={isPhone||isTablet}/>;
  const directory = (selectRecord, activeRecordId) => (
    <MobilePricing
          initialDetail={isPhone ? compactPrice : null} onRecordChange={setCompactId}
          pricing={paginatedPricing}
          onSelectRecord={selectRecord} activeRecordId={activeRecordId}
          allPricing={pricing}
          pricingProjection={pricingProjection}
          loading={initialLoading}
          isFetching={mobileIsFetching}
          isLoadingMore={mobileLoadingMore}
          errorMessage={loadError}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          kpiFilter={kpiFilter}
          setKpiFilter={setKpiFilter}
          onRefresh={fetchPricing}
          hasMore={pagination.hasNextPage}
          onLoadMore={handleMobileLoadMore}
          onViewAnalytics={handleOpenPricingStats}
          canEdit={canSelectPricing} onPriceConfirmed={onPriceConfirmed} onOpenAdd={onOpenAdd}
          onOpenFilters={()=>setFilterOpen(true)} filterSheetOpen={filterOpen}
          actionNotice={actionNotice}
          selectionEnabled={canSelectPricing}
          selectedIds={selection.selectedIds}
          onSelect={selection.handleToggleSelect}
          onSelectAll={selection.handleSelectAll}
        />
  );
  if (isPhone) {
    return (
      <div className="min-h-screen">
        <SEOHead
          title="Pricing"
          description="Review platform fallback and facility pricing evidence."
        />
        {directory()}
        {filter}
        <PricingStatisticsSheet open={analyticsModalOpen} onClose={()=>setAnalyticsModalOpen(false)} summary={pricingSummary} loading={initialLoading||isFetching} error={loadError}/>
      </div>
    );
  }

  if (isTablet) {
    return (
      <>
        <SEOHead
          title="Pricing"
          description="Review platform fallback and facility pricing evidence."
        />
        <CanonicalDirectoryLayout pairedDirectory
          name="Pricing" initialRecordId={compactPrice?.id} onRecordChange={setCompactId}
          records={paginatedPricing}
          focused={focusedPrice}
          onFocus={setFocused}
          renderDirectory={directory}
          renderDetail={(price, layout) => (
            <PricingDetailRail price={price} loading={initialLoading}
              hasFilter={Boolean(desktopFilters.search || (desktopFilters.kpiFilter || 'all') !== 'all' || desktopFilters.family !== 'all')}
              canEdit={canSelectPricing} onPriceConfirmed={onPriceConfirmed} {...layout} />
          )}
        />
        {filter}
        <PricingStatisticsSheet open={analyticsModalOpen} onClose={()=>setAnalyticsModalOpen(false)} summary={pricingSummary} loading={initialLoading||isFetching} error={loadError}/>
      </>
    );
  }

  return (
    <>
      <SEOHead
        title="Pricing"
        description="Review platform fallback and facility pricing evidence."
      />
      <PricingDesktopWorkspace
        rows={paginatedPricing}
        summary={pricingSummary}
        totalCount={pricingTotalCount}
        loading={initialLoading}
        isFetching={isFetching}
        error={loadError}
        filters={desktopFilters}
        setFilters={setDesktopFilters}
        retry={fetchPricing}
        pagination={pagination}
        sortConfig={sortConfig}
        onSort={handleSort}
        focusedPrice={focusedPrice}
        setFocused={setFocused}
        selectable={canSelectPricing}
        selectedIds={selection.selectedIds}
        allSelected={selection.allSelected}
        someSelected={selection.someSelected}
        onToggleSelect={selection.handleToggleSelect}
        onSelectClick={selection.handleSelectClick}
        onSelectAll={selection.handleSelectAll}
        moduleRailItems={chrome.moduleRailItems}
        routingPath={chrome.routingPath}
        onRailNavigate={chrome.handleRailNavigate}
        onOpenStats={handleOpenPricingStats} analyticsModalOpen={analyticsModalOpen}
        canEdit={canSelectPricing} onPriceConfirmed={onPriceConfirmed} onOpenAdd={onOpenAdd}
        onOpenFilters={()=>setFilterOpen(true)} filterSheetOpen={filterOpen}
      />
      {filter}
        <PricingStatisticsSheet open={analyticsModalOpen} onClose={()=>setAnalyticsModalOpen(false)} summary={pricingSummary} loading={initialLoading||isFetching} error={loadError}/>
      {canSelectPricing && (
        <BulkActionBar
          selectedCount={selection.selectedIds.length}
          onClear={selection.clearSelection}
        >
          <Button
            variant="ghost"
            size="icon"
            disabled
            data-state="unavailable"
            title="Bulk price changes are unavailable"
            aria-label="Bulk price changes are unavailable"
            className="h-10 w-10 rounded-pill bg-muted/30 text-muted-foreground disabled:opacity-40"
          >
            <LockKeyhole className="h-5 w-5" />
          </Button>
        </BulkActionBar>
      )}
    </>
  );
};
