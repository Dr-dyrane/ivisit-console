import React,{useState} from 'react';
import {FilterSheet} from '../../common/FilterSheet';
import {activePricingFacet,pricingFacetFilters} from './pricingPageModel';
import {getMobilePricingKpis} from '../../mobile/pricing/mobilePricingModel';
import { LockKeyhole } from 'lucide-react';
import { MobilePricing } from '../../mobile/MobilePricing';
import { TabletPricing } from '../../tablet/TabletPricing';
import { PricingStatisticsSheet } from '../../mobile/pricing/PricingStatisticsSheet';
import { BulkActionBar } from '../../common/BulkActionBar';
import { SEOHead } from '../../common/SEOHead';
import { Button } from '../../ui/button';
import { PricingDesktopWorkspace } from './PricingDesktopWorkspace';
import { PricingDetailRail } from './PricingDetailRail';

export const PricingManagementPageView = ({ controller, chrome, isPhone, isTablet, onOpenFacilityPricing }) => {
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

  const [filterOpen,setFilterOpen]=useState(false);
  const filter=<FilterSheet isOpen={filterOpen} onOpenChange={setFilterOpen} filterSchema={[{key:'facet',type:'select',label:'Show',options:getMobilePricingKpis({}).map(({id,label,color})=>({value:id,label:id==='all'?'All rules':label,color}))}]} initialValues={{search:searchTerm,facet:activePricingFacet(activeTab,kpiFilter)}} resetValues={{search:searchTerm,facet:'all'}} resetLabel="Clear" onApply={next=>setDesktopFilters({search:next.search,...pricingFacetFilters(next.facet)})} workflowPresentation isMobile={isPhone||isTablet}/>;
  if (isPhone) {
    return (
      <div className="min-h-screen">
        <SEOHead
          title="Pricing"
          description="Review platform fallback and facility pricing evidence."
        />
        <MobilePricing
          pricing={paginatedPricing}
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
          onOpenFacilityPricing={onOpenFacilityPricing}
          onOpenFilters={()=>setFilterOpen(true)} filterSheetOpen={filterOpen}
          actionNotice={actionNotice}
          selectionEnabled={canSelectPricing}
          selectedIds={selection.selectedIds}
          onSelect={selection.handleToggleSelect}
          onSelectAll={selection.handleSelectAll}
        />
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
        <TabletPricing
          pricing={paginatedPricing}
          summary={pricingSummary}
          totalCount={pricingTotalCount}
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          kpiFilter={kpiFilter}
          setKpiFilter={setKpiFilter}
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          loading={initialLoading}
          isFetching={mobileIsFetching}
          isLoadingMore={mobileLoadingMore}
          errorMessage={loadError}
          onRetry={fetchPricing}
          onRefresh={fetchPricing}
          onViewAnalytics={handleOpenPricingStats}
          onOpenFilters={()=>setFilterOpen(true)} filterSheetOpen={filterOpen}
          actionNotice={actionNotice}
          focusedPrice={focusedPrice}
          onFocusPrice={setFocused}
          selectionEnabled={canSelectPricing}
          selectedIds={selection.selectedIds}
          onSelect={selection.handleToggleSelect}
          onSelectClick={selection.handleSelectClick}
          onSelectAll={selection.handleSelectAll}
          allSelected={selection.allSelected}
          someSelected={selection.someSelected}
          hasMore={pagination.hasNextPage}
          onLoadMore={handleMobileLoadMore}
          detail={(
            <PricingDetailRail
              price={focusedPrice}
              loading={initialLoading}
              hasFilter={Boolean(
                desktopFilters.search
                || (desktopFilters.kpiFilter || 'all') !== 'all'
                || desktopFilters.family !== 'all'
              )}
              onOpenFacilityPricing={onOpenFacilityPricing}
              embedded
            />
          )}
        />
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
        onOpenStats={handleOpenPricingStats}
        onOpenFacilityPricing={onOpenFacilityPricing}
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
