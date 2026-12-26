import React, { useRef } from 'react';
import {
  AlertTriangle,
  BadgeDollarSign,
  ChevronRight,
  Plus,
} from 'lucide-react';
import { WorkspaceStage } from '../../console/WorkspaceStage';
import { SignalPanel } from '../../console/SignalPanel';
import { KpiStrip } from '../../console/KpiStrip';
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
import { ROW_IDENTITY_TONES, ROW_TRAILING_META } from '../../mobile/canon/GroupedList';
import {
  useListKeyboardNav,
  useScrollResetOnPage,
} from '../../../hooks/useListKeyboardNav';
import { PricingDetailRail } from './PricingDetailRail';
import {
  getPricingKpiCount,
  formatPricingAmountWithUnit,
  getPricingScopeLabel,
  getPricingSourceIdentity,
  getPricingRuleName,
  getPricingRateIdentity,
  getPricingWorkspaceState,
  PRICING_KPI_DEFINITIONS, activePricingFacet, pricingFacetFilters,
  PRICING_SIGNAL_TONES,
} from './pricingPageModel';

const OPTIONS = PRICING_KPI_DEFINITIONS;
const GRID = 'grid-cols-[minmax(0,1fr)_minmax(0,auto)]';
const GRID_SELECT = 'grid-cols-[28px_minmax(0,1fr)_minmax(0,auto)]';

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
  onRailNavigate, canEdit, onPriceConfirmed, onOpenAdd, onOpenStats, onOpenFilters, filterSheetOpen,
}) => {
  const listRef = useRef(null);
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
    icon: signalState.iconId === 'error'
      ? AlertTriangle
      : OPTIONS.find(option => option.id === signalState.iconId)?.icon || BadgeDollarSign,
  };
  const grid = selectable ? GRID_SELECT : GRID;

  useScrollResetOnPage(listRef, pagination.currentPage);
  const onKeyDown = useListKeyboardNav({
    items: rows,
    focusedItem: focusedPrice,
    setFocusedId: setFocused,
    onOpen: (row) => setFocused(row.id),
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
        <PricingDetailRail
          price={focusedPrice}
          canEdit={canEdit} onPriceConfirmed={onPriceConfirmed}
          loading={loading}
          hasFilter={hasFilter}
        />
      )}
    >
      <SignalPanel
        signal={signal}
        loading={loading}
        toneClassMap={PRICING_SIGNAL_TONES}
      >
        <KpiStrip
          options={OPTIONS}
          getCount={(id) => getPricingKpiCount(summary, totalCount, id)}
          kpiFilter={active}
          setKpiFilter={(id) => setFilters((previous) => ({
            ...previous,
            ...pricingFacetFilters(id),
          }))}
          loading={loading}
          isFetching={isFetching}
          pinnedIds={['override', 'global']}
          importance={{ all: 0, override: 1, global: 2 }}
          defaultId="all"
          dataAttr="data-pricing-state"
        />
      </SignalPanel>

      <ActivitySheet
        loading={loading}
        isFetching={isFetching}
        failedEmpty={failedEmpty}
        pagination={pagination}
        itemNoun="pricing rules"
        toolbar={(
          <SheetToolbar
            searchValue={filters.search}
            onSearchCommit={(search) => setFilters((previous) => ({
              ...previous,
              search,
            }))}
            searchPlaceholder="Search pricing rules..."
            searchTestId="pricing-sheet-search"
            onRefresh={retry}
            refreshing={isFetching}
            refreshNoun="pricing rules"
            preFilterSlot={canEdit&&onOpenAdd?<Button variant="ghost" size="icon" aria-label="Add price" title="Add price" className="h-12 w-12 rounded-button bg-muted/30 text-muted-foreground shadow-sm hover:bg-foreground/10 hover:text-foreground active:scale-95" onClick={()=>onOpenAdd()}><Plus className="h-4 w-4"/></Button>:null}
            primarySlot={<Button variant="ghost" onClick={onOpenStats}>Statistics</Button>}
            onOpenFilters={onOpenFilters} filterSheetOpen={filterSheetOpen} filtersActive={hasFilter}
          />
        )}
        errorBanner={error && rows.length ? (
          <div className="mt-3 rounded-inner bg-amber-500/10 px-4 py-3 text-sm text-amber-800 dark:text-amber-200">
            Pricing did not refresh. Showing the previous results.
          </div>
        ) : null}
      >
        <div
          ref={listRef}
          role="listbox"
          tabIndex={0}
          onKeyDown={onKeyDown}
          aria-label="Pricing rules list"
          style={{ outline: 'none' }}
          className="mt-3 min-h-0 flex-1 overflow-y-auto rounded-card bg-background/30 p-3 no-scrollbar dark:bg-black/[0.08]"
        >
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
            <span className="justify-self-end pr-9">Price</span>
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

          {!loading && rows.map((row) => {
            const checked = selectedIds.includes(row.id);
            const ruleName = getPricingRuleName(row);
            const rate = getPricingRateIdentity(row);
            const RateIcon = rate.icon;
            const source = getPricingSourceIdentity(row);
            const SourceIcon = source.icon;
            const scope = getPricingScopeLabel(row);
            const amount = formatPricingAmountWithUnit(row);

            return (
              <ListRowShell grouped minHeight="min-h-[72px]"
                key={`${row.family || row._pricingType}-${row.id}`}
                id={row.id}
                dataAttrName="data-pricing-row"
                gridCols={grid}
                selected={focusedPrice?.id === row.id}
                onFocus={() => setFocused(row.id)}
                onOpen={() => setFocused(row.id)}
                ariaLabel={[ruleName, row.family || row._pricingType || 'service', scope, amount].join(', ')}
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
                  <span className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-pill identity-orb ${ROW_IDENTITY_TONES[rate.tone]}`}>
                    <RateIcon className="h-5 w-5" aria-hidden="true" />
                    {source.id === "facility" && <span data-orb-status={source.id} title={source.label} aria-hidden="true" className="absolute -bottom-px -right-px flex h-[17px] w-[17px] items-center justify-center rounded-pill identity-orb-marker bg-inherit"><SourceIcon size={11} strokeWidth={2.7}/></span>}
                  </span>
                  <div className="min-w-0 flex-1">
                    <FadingText as="div" className="text-sm font-medium text-foreground" title={ruleName}>{ruleName}</FadingText>
                  </div>
                </div>
                <div className="flex min-w-0 items-center justify-end gap-1">
                  <span data-pricing-trailing-price className={`min-w-0 whitespace-nowrap text-right ${ROW_TRAILING_META}`}>{amount}</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={(event) => {
                      event.stopPropagation();
                      setFocused(row.id);
                    }}
                    className="h-8 w-8 shrink-0 rounded-pill px-0 text-muted-foreground hover:bg-foreground/10 hover:text-foreground active:scale-95"
                    aria-label="Inspect pricing rule"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </div>
              </ListRowShell>
            );
          })}
        </div>
      </ActivitySheet>
    </WorkspaceStage>
  );
};
