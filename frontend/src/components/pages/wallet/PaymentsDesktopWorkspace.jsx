import {CardPaymentNotice} from './CardPaymentNotice';
import { getOrganizationPaymentGroup } from './organizationPaymentActivity';
import React, { useMemo } from 'react';
import { PayoutReviewEntry } from './OrganizationPayoutReview';
import { AlertCircle, History, LockKeyhole, ShieldCheck, Wallet } from 'lucide-react';
import { getConsoleModuleRailItems } from '../../../config/consoleModuleRail';
import { Button } from '../../ui/button';
import { BulkActionBar } from '../../common/BulkActionBar';
import { ActivitySheet } from '../../console/ActivitySheet';
import { DirectoryDisclosure } from '../../console/DirectoryDisclosure';
import { EmptyState, ErrorBanner, LoadErrorState, SkeletonRows } from '../../console/primitives';
import { useWayfindingNav, WorkspaceStage } from '../../console/WorkspaceStage';
import { PaymentDetailRail } from './PaymentDetailRail';
import { PaymentRow, PaymentsListHeader, PaymentsToolbar, PaymentsActivityTabs } from './PaymentsActivity';
import { PaymentsMetrics } from './PaymentsMetrics';
import { getPaymentSignal, getWalletActivityHeadline, hasWalletFilters } from './walletPageModel';
import { usePaymentsDesktopController } from './usePaymentsDesktopController';

const paymentSignalIcons = {
  'load-error': AlertCircle,
  'refresh-error': AlertCircle,
  empty: Wallet,
  ready: ShieldCheck,
};

export const PaymentsDesktopWorkspace = ({
  loading,
  wallet,
  ledger,
  payments,
  paymentMethods,
  readState,
  financeMetrics,
  financeMetricsStale,
  loadError,
  hasLoaded,
  isFetching,
  hasMore, loadingMore, onLoadMore,
  roleKind,
  activeTab,
  setActiveTab,
  fetchData,
  onPaymentOpen,
  onOpenPayout,payoutEntryLabel,
  formatCurrency,
  formatPaymentMethod,
  formatPaymentDescription,
  search,
  onSearchCommit,
  filters,
  filterSheetOpen,
  onOpenFilters,
}) => {
  const { routingPath, handleRailNavigate } = useWayfindingNav();
  const moduleRailItems = useMemo(() => getConsoleModuleRailItems(roleKind), [roleKind]);
  const signalProjection = getPaymentSignal({ loadError, hasLoaded, wallet, ledger, payments });
  const signal = {
    ...signalProjection,
    icon: paymentSignalIcons[signalProjection.kind],
  };
  const workspace = usePaymentsDesktopController({
    activeTab,
    setActiveTab,
    ledger,
    payments,
    readState,
    loadError,
    search,
    filters,
    onPaymentOpen,
    hasMore, loadingMore, onLoadMore,
  });

  return (
    <>
      <WorkspaceStage
        moduleRailItems={moduleRailItems}
        activePath="/wallet"
        routingPath={routingPath}
        onRailNavigate={handleRailNavigate}
        rail={(
          <PaymentDetailRail
            entry={workspace.focusedEntry}
            entryKind={activeTab}
            loading={loading}
            wallet={wallet}
            paymentMethods={paymentMethods}
            readState={readState}
            financeMetrics={financeMetrics}
            financeMetricsStale={financeMetricsStale}
            ledgerCount={ledger.length}
            paymentsCount={payments.length}
            onOpenReceipt={onPaymentOpen}
            formatCurrency={formatCurrency}
            formatPaymentMethod={formatPaymentMethod}
            formatPaymentDescription={formatPaymentDescription}
          />
        )}
      >
          <PaymentsMetrics
            loading={loading}
            wallet={wallet}
            readState={readState}
            financeMetrics={financeMetrics}
            financeMetricsStale={financeMetricsStale}
          />
        <CardPaymentNotice/>
        <PayoutReviewEntry onOpen={onOpenPayout} detail={payoutEntryLabel}/>
        <PaymentsActivityTabs activeTab={activeTab} canReadLedger={roleKind === 'admin'} setActiveTab={workspace.handleTabChange}/>
        <DirectoryDisclosure className="px-3 shrink-0" headline={loading ? 'Loading payment records…' : workspace.activeUnavailable || !loadError ? getWalletActivityHeadline(activeTab, { activityBlocked: workspace.activeUnavailable, items: workspace.activeItems }) : signal.headline}
          lead={loading ? {label:'Loading',tone:'muted'} : signal} hasFilter={Boolean(search) || hasWalletFilters(filters)} subhead="" findTitle="Find payments">
            <PaymentsToolbar
              activeTab={activeTab}
              loading={loading}
              isFetching={isFetching}
              onRefresh={fetchData}
              search={search}
              onSearchCommit={onSearchCommit}
              filters={filters}
              filterSheetOpen={filterSheetOpen}
              onOpenFilters={onOpenFilters}
            />
        </DirectoryDisclosure>
        <ActivitySheet
          loading={loading}
          isFetching={isFetching}
          failedEmpty={workspace.failedEmpty}
          pagination={workspace.pagination}
          itemNoun={workspace.itemNoun}
          loadingLabel="Loading payment records"
          errorBanner={loadError && !workspace.failedEmpty ? (
            <ErrorBanner
              title="Payments refresh failed"
              message={`${loadError} Current rows remain visible and may be out of date.`}
              onRetry={fetchData}
              testId="payments-error-state"
            />
          ) : null}
        >
          <div
            ref={workspace.listScrollRef}
            role="region"
            tabIndex={0}
            onKeyDown={workspace.handleListKeyDown}
            aria-label={activeTab === 'ledger' ? 'Transaction history list' : 'Patient payments list'}
            style={{ outline: 'none' }}
            className="mt-3 min-h-0 flex-1 overflow-y-auto py-3 no-scrollbar"
          >
            {loading && <SkeletonRows />}
            {!loading && workspace.failedEmpty && (
              <LoadErrorState title="Payments did not load" message={loadError} onRetry={fetchData} />
            )}
            {!loading && !workspace.failedEmpty && (
              <>
                <PaymentsListHeader
                  sortConfig={workspace.sortConfig}
                  onSort={workspace.handleSort}
                  allSelected={workspace.allSelected}
                  someSelected={workspace.someSelected}
                  onSelectAll={workspace.handleSelectAll}
                />
                {workspace.activeItems.length === 0 && (
                  <EmptyState
                    icon={History}
                    heading={workspace.activeUnavailable
                      ? activeTab === 'ledger' ? 'Transaction history unavailable' : 'Patient payments unavailable'
                      : workspace.isNarrowed
                      ? `No matching ${activeTab === 'ledger' ? 'transactions' : 'patient payments'}`
                      : activeTab === 'ledger' ? 'No transactions available' : 'No patient payments available'}
                    body={workspace.activeUnavailable
                      ? 'This payment activity is not available for the current account.'
                      : workspace.isNarrowed
                      ? 'Change your search or filters.'
                      : 'No records are available in this tab for the current account.'}
                  />
                )}
                {workspace.activeItems.map((item,index) => (
                  <React.Fragment key={item.id}>
                  {item.activity_type && getOrganizationPaymentGroup(item) !== getOrganizationPaymentGroup(workspace.activeItems[index-1]) && (
                    <h3 className="px-4 pt-3 pb-2 text-sm font-semibold text-foreground">{getOrganizationPaymentGroup(item)}</h3>
                  )}
                  <PaymentRow
                    key={item.id}
                    item={item}
                    activeTab={activeTab}
                    selected={workspace.focusedEntry?.id === item.id}
                    checked={workspace.selectedIds.includes(item.id)}
                    onFocus={() => workspace.setFocusedId(item.id)}
                    onOpen={() => workspace.handleOpen(item)}
                    onToggleSelect={workspace.handleToggleSelect}
                    onSelectClick={workspace.handleSelectClick}
                    formatCurrency={formatCurrency}
                    walletCurrency={wallet?.currency}
                    formatPaymentMethod={formatPaymentMethod}
                    formatPaymentDescription={formatPaymentDescription}
                  />
                  </React.Fragment>
                ))}
              </>
            )}
          </div>
        </ActivitySheet>
      </WorkspaceStage>
      <BulkActionBar selectedCount={workspace.selectedIds.length} onClear={workspace.clearSelection}>
        <Button
          variant="ghost"
          size="icon"
          disabled
          className="h-10 w-10 rounded-pill bg-muted/30 text-muted-foreground disabled:opacity-50"
          title="Bulk payment actions are unavailable"
          aria-label="Bulk payment actions are unavailable"
        >
          <LockKeyhole className="h-5 w-5" />
        </Button>
      </BulkActionBar>
    </>
  );
};
