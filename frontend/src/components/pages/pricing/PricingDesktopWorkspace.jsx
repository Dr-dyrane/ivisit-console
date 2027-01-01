import { DirectoryAddButton } from '../../console/DirectoryAdd';
import {SpatialRecordGlyph} from '../../console/SpatialRecordGlyph';
import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BadgeDollarSign,
  ChartNoAxesCombined,
} from 'lucide-react';
import { WorkspaceStage } from '../../console/WorkspaceStage';
import { DirectoryDisclosure } from '../../console/DirectoryDisclosure';
import { MobileKPIStrip } from '../../mobile/MobileKPIStrip';
import { WorkflowSheetNavigationProvider } from '../../mobile/canon/WorkflowSheetNavigation';
import {
  ActivitySheet,
  ListRowShell,
  SheetToolbar,
  SortableColumnHeader,
} from '../../console/ActivitySheet';
import {
  EmptyState,
  LoadErrorState,
  Shimmer,
} from '../../console/primitives';
import { Button } from '../../ui/button';
import { Checkbox } from '../../ui/checkbox';
import { FadingText } from '../../ui/FadingText';
import { GROUP_PANEL_PAGE_CANVAS, Hairline, ROW_IDENTITY_TONES, ROW_TRAILING_VALUE } from '../../mobile/canon/GroupedList';
import {
  useListKeyboardNav,
  useScrollResetOnPage,
} from '../../../hooks/useListKeyboardNav';
import { PricingDetailRail } from './PricingDetailRail';
import {
  getPricingKpiCount,
  formatPricingAmountWithUnit,
  getPricingDesktopScope,
  getPricingSourceIdentity,
  getPricingRuleName,
  getPricingRateIdentity,
  getPricingWorkspaceState,
  PRICING_KPI_DEFINITIONS, activePricingFacet, pricingFacetFilters,
} from './pricingPageModel';

const OPTIONS = PRICING_KPI_DEFINITIONS;
const GRID = 'grid-cols-[minmax(0,1.2fr)_minmax(0,0.85fr)_minmax(130px,0.75fr)]';
const GRID_SELECT = 'grid-cols-[28px_minmax(0,1.2fr)_minmax(0,0.85fr)_minmax(130px,0.75fr)]';

export const PricingDesktopWorkspace = ({
  rows,
  summary,
  totalCount,
  loading,
  isFetching,
  error,
  filters,
  setFilters,
  retry,
  pagination,
  sortConfig,
  onSort,
  focusedPrice,
  setFocused,
  selectable = false,
  selectedIds = [],
  allSelected = false,
  someSelected = false,
  onToggleSelect,
  onSelectClick,
  onSelectAll,
  moduleRailItems,
  routingPath,
  onRailNavigate, canEdit, onPriceConfirmed, onOpenAdd, onOpenStats, analyticsModalOpen, onOpenFilters, filterSheetOpen,
}) => {
  const listRef = useRef(null);
  const [collapsed,setCollapsed] = useState(false);
  const openRecord = id=>{setCollapsed(false);setFocused(id);};
  const active = activePricingFacet(filters.family, filters.kpiFilter);
  const { failedEmpty, signal: signalState } = getPricingWorkspaceState({
    summary,
    totalCount,
    active,
    error,
    rowCount: rows.length,
  });
  const hasFilter = Boolean(
    filters.search || active !== 'all' || filters.family !== 'all',
  );
  const signal = {
    ...signalState,
    subhead: undefined,
    icon: signalState.iconId === 'error'
      ? AlertTriangle
      : OPTIONS.find(option => option.id === signalState.iconId)?.icon || BadgeDollarSign,
  };
  const grid = selectable ? GRID_SELECT : GRID;

  useScrollResetOnPage(listRef, pagination.accumulates ? pagination.scopeRevision : pagination.currentPage);
  const onKeyDown = useListKeyboardNav({
    items: rows,
    focusedItem: focusedPrice,
    setFocusedId: setFocused,
    onOpen: (row) => openRecord(row.id),
    scrollRef: listRef,
    rowAttr: 'data-pricing-row',
  });

  return (
    <WorkspaceStage
      moduleRailItems={moduleRailItems}
      activePath="/pricing"
      routingPath={routingPath}
      onRailNavigate={onRailNavigate}
      rail={(
        <div style={{display:collapsed?'none':'contents'}} aria-hidden={collapsed?true:undefined}>
        <WorkflowSheetNavigationProvider onCollapse={()=>setCollapsed(true)} collapseLabel="Collapse pricing details">
        <PricingDetailRail canvas
          price={focusedPrice}
          canEdit={canEdit} onPriceConfirmed={onPriceConfirmed}
          loading={loading}
          hasFilter={hasFilter}
        />
        </WorkflowSheetNavigationProvider>
        </div>
      )}
    >
      <div className="px-3 shrink-0">
        <DirectoryDisclosure headline={loading?'Loading pricing':signal.headline}
          addControl={canEdit && onOpenAdd && <DirectoryAddButton aria-label="Add price" onClick={() => onOpenAdd()} />}
          lead={loading?{label:'Loading',tone:'muted'}:signal}
          hasFilter={hasFilter}
          onSignalActivate={loading?undefined:failedEmpty?retry:active!=='all'?()=>setFilters(previous=>({...previous,...pricingFacetFilters('all')})):undefined}
          actionLabel={failedEmpty?'Retry pricing':'Show all pricing rules'} findTitle="Find prices">
        <MobileKPIStrip
          kpis={OPTIONS.map(option=>({...option,value:getPricingKpiCount(summary,totalCount,option.id)}))}
          activeKpi={active}
          onKpiClick={(id)=>setFilters(previous=>({...previous,...pricingFacetFilters(id)}))}
          loading={loading} loadingCount={5} animateOnMount={false} wrap={false}
        />
          <SheetToolbar canvas
            searchValue={filters.search}
            onSearchCommit={(search) => setFilters((previous) => ({
              ...previous,
              search,
            }))}
            searchPlaceholder="Search pricing rules"
            searchTestId="pricing-sheet-search"
            onRefresh={retry}
            refreshing={isFetching}
            refreshNoun="pricing rules"
            primarySlot={<Button variant="ghost" onClick={onOpenStats} aria-label="Pricing stats" aria-haspopup="dialog" aria-expanded={analyticsModalOpen} data-state={analyticsModalOpen ? 'open' : 'idle'} className="h-11 gap-2 rounded-pill surface-control px-3 text-xs font-medium"><ChartNoAxesCombined className="h-4 w-4"/>Stats</Button>}
            onOpenFilters={onOpenFilters} filterSheetOpen={filterSheetOpen} filtersActive={hasFilter}
          />
        </DirectoryDisclosure>
      </div>

      <ActivitySheet canvas hideCountWhenSinglePage
        loading={loading}
        isFetching={isFetching}
        failedEmpty={failedEmpty}
        pagination={pagination}
        itemNoun="pricing rules"
        errorBanner={error && rows.length ? (
          <div className="mt-3 rounded-inner bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
            Pricing did not refresh. Showing the previous results.
          </div>
        ) : null}
      >
        <div
          ref={listRef}
          role="region"
          tabIndex={0}
          onKeyDown={onKeyDown}
          aria-label="Pricing rules list"
          style={{ outline: 'none' }}
          className="mt-3 min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain no-scrollbar"
        >
          <div data-desktop-pricing-group className={GROUP_PANEL_PAGE_CANVAS}>
          <div className={`grid ${grid} items-center gap-2 px-4 pb-3 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground`}>
            {selectable && (
              <Checkbox
                checked={someSelected ? 'indeterminate' : allSelected}
                onCheckedChange={onSelectAll}
                onClick={(event) => event.stopPropagation()}
                aria-label={allSelected ? 'Clear pricing selection' : 'Select all pricing rules'}
                className="h-4 w-4"
              />
            )}
            <div className="flex min-w-0 items-center gap-3"><span>Rule</span>
            <SortableColumnHeader
              label="Updated"
              sortKey="updated_at"
              sortConfig={sortConfig}
              onSort={onSort}
            /></div>
            <span data-pricing-scope-header>Scope</span>
            <span className="justify-self-end">Price</span>
          </div>

          {loading && (
            <div className="space-y-2">
              {Array.from({ length: 7 }, (_, index) => (
                <Shimmer key={index} className="h-[80px] rounded-card" />
              ))}
            </div>
          )}

          {!loading && failedEmpty && (
            <LoadErrorState title="Pricing did not load" message={error} onRetry={retry} />
          )}

          {!loading && !error && totalCount === 0 && (
            <EmptyState
              icon={BadgeDollarSign}
              heading={hasFilter ? 'No matching pricing rules' : 'No pricing rules'}
              body={hasFilter
                ? 'Change the family, price source, or search.'
                : 'Pricing rules will appear here.'}
            >
              {hasFilter && (
                <Button
                  variant="ghost"
                  onClick={() => setFilters((previous) => ({
                    ...previous,
                    search: '',
                    family: 'all',
                    kpiFilter: 'all',
                  }))}
                  className="rounded-pill bg-muted/30 px-5 font-semibold active:scale-95"
                >
                  Show all pricing rules
                </Button>
              )}
            </EmptyState>
          )}

          {!loading && rows.map((row,index) => {
            const checked = selectedIds.includes(row.id);
            const ruleName = getPricingRuleName(row);
            const rate = getPricingRateIdentity(row);
            const RateIcon = rate.icon;
            const source = getPricingSourceIdentity(row);
            const SourceIcon = source.icon;
            const scope = getPricingDesktopScope(row);
            const amount = formatPricingAmountWithUnit(row);

            return (
              <React.Fragment key={`${row.family || row._pricingType}-${row.id}`}>
              {index>0 && <Hairline inset={0}/>}
              <ListRowShell grouped minHeight="min-h-[72px]"
                id={row.id}
                dataAttrName="data-pricing-row"
                gridCols={grid}
                selected={focusedPrice?.id === row.id}
                onFocus={() => openRecord(row.id)}
                onOpen={() => openRecord(row.id)}
                ariaLabel={[ruleName, row.family || row._pricingType || 'service', scope.label, amount].join(', ')}
              >
                {selectable && (
                  <Checkbox
                    checked={checked}
                    onCheckedChange={(value) => onToggleSelect?.(row.id, value)}
                    onClick={(event) => {
                      onSelectClick?.(event);
                      event.stopPropagation();
                    }}
                    aria-label={checked ? `Deselect ${ruleName}` : `Select ${ruleName}`}
                    className="h-4 w-4"
                  />
                )}
                <div className="flex min-w-0 items-center gap-3">
                  <span className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-pill spatial-identity ${ROW_IDENTITY_TONES[rate.tone]}`} style={{background:"transparent"}}>
                    <SpatialRecordGlyph kind="pricing" icon={RateIcon} size={38}/>
                    {source.id === "facility" && scope.kind === "facility" && <span data-orb-status={source.id} title={source.label} aria-hidden="true" className="absolute -bottom-px -right-px flex h-[17px] w-[17px] items-center justify-center rounded-pill identity-orb-marker bg-inherit"><SourceIcon size={11} strokeWidth={2.7}/></span>}
                  </span>
                  <div className="min-w-0 flex-1">
                    <FadingText as="div" className="text-sm font-medium text-foreground" title={ruleName}>{ruleName}</FadingText>
                  </div>
                </div>
                <FadingText as="div" data-pricing-scope-column data-scope-kind={scope.kind} className="min-w-0 text-sm text-muted-foreground" title={scope.label}>{scope.label}</FadingText>
                <div className="flex min-w-0 items-center justify-end gap-1">
                  <span data-pricing-trailing-price className={`min-w-0 whitespace-nowrap text-right ${ROW_TRAILING_VALUE}`}>{amount}</span>
                </div>
              </ListRowShell>
              </React.Fragment>
            );
          })}
          </div>
        </div>
      </ActivitySheet>
    </WorkspaceStage>
  );
};
