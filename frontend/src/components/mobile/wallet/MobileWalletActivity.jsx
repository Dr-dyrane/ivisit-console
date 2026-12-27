import { getWalletAmountTone } from '../../pages/wallet/walletPresentation';
import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  History,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';
import { formatRelativeTime } from '../../../utils/activityUtils';
import {
  getPaymentDescription,
  isCompletedPayment,
  normalizedValue,
} from '../../pages/wallet/walletPageModel';
import { MobileListRow, SearchRow, UpdatingPillRow } from '../canon';
import { RowTrailingValue } from '../canon/GroupedList';
import {
  MobileListEmpty,
  MobileListEnd,
  MobileListLoadMore,
  MobileListLoadingMore,
} from '../MobileListStates';

export const WALLET_ACTIVITY_TABS = [
  { id: 'ledger', label: 'Transactions' },
  { id: 'payments', label: 'Patient payments' },
];

export const WalletActivityTabButtons = ({ activeTab, setActiveTab }) => (
  <>
    {WALLET_ACTIVITY_TABS.map((tab) => {
      const selected = activeTab === tab.id;
      return (
        <button
          key={tab.id}
          type="button"
          role="tab"
          onClick={() => setActiveTab(tab.id)}
          aria-selected={selected}
          className={`h-9 rounded-button text-xs font-semibold transition-all active:scale-[0.96] ${selected
            ? 'bg-background text-foreground shadow-sm'
            : 'text-muted-foreground'
          }`}
        >
          {tab.label}
        </button>
      );
    })}
  </>
);

export const WalletActivityTabs = ({ activeTab, setActiveTab }) => (
  <div
    className="mb-3 grid grid-cols-2 gap-1 rounded-inner bg-muted/20 p-1"
    role="tablist"
    aria-label="Payment activity source"
  >
    <WalletActivityTabButtons activeTab={activeTab} setActiveTab={setActiveTab} />
  </div>
);

export const UnavailableBulkPaymentAction = () => (
  <button
    type="button"
    disabled
    aria-label="Bulk payment actions are unavailable"
    title="Bulk payment actions are unavailable"
    className="flex h-8 w-8 items-center justify-center rounded-button bg-foreground/[0.05] text-muted-foreground opacity-50 dark:bg-white/[0.06]"
  >
    <LockKeyhole className="h-4 w-4" />
  </button>
);

export const MobileWalletActivityRow = ({
  item,
  activeTab,
  wallet,
  formatCurrency,
  selected,
  selectionMode,
  onToggleSelect,
  onLongPress,
  onOpen,
}) => {
  const isLedger = activeTab === 'ledger';
  const paymentStatus = normalizedValue(item.status);
  const isCredit = isLedger ? normalizedValue(item.transaction_type) === 'credit' : isCompletedPayment(item);
  const amount = item.amount == null || item.amount === '' ? NaN : Number(item.amount);
  const rowCurrency = isLedger ? wallet?.currency : item.currency;
  const ledgerType = normalizedValue(item.transaction_type);
  const direction = amount !== 0 && isLedger && ['credit', 'debit'].includes(ledgerType) ? (isCredit ? '+' : '-') : '';
  const signedAmount = Number.isFinite(amount) && /^[A-Z]{3}$/i.test(rowCurrency || '')
    ? direction + formatCurrency(direction ? Math.abs(amount) : amount, rowCurrency)
    : 'Unavailable';
  const timestamp = item.created_at && Number.isFinite(Date.parse(item.created_at)) ? formatRelativeTime(item.created_at) : null;
  const orbClass = isLedger
    ? isCredit
      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-200'
      : 'bg-foreground/[0.07] text-muted-foreground dark:bg-white/[0.08]'
    : isCredit
      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-200'
      : ['failed', 'declined'].includes(paymentStatus)
        ? 'bg-destructive/10 text-destructive'
        : paymentStatus === 'refunded'
          ? 'bg-sky-500/12 text-sky-700 dark:text-sky-200'
          : 'bg-amber-500/12 text-amber-700 dark:text-amber-200';

  return (
    <MobileListRow
      item={item}
      dataAttr="data-mobile-payment-row"
      onOpen={onOpen}
      ariaLabel={[isLedger ? 'Transaction' : 'Patient payment', signedAmount, isLedger ? ledgerType : paymentStatus, timestamp].filter(Boolean).join(', ')}
      roomy
      titleClassName="!text-sm"
      showStatusRail={false}
      fadeOverflow
      orbClass={orbClass}
      icon={isLedger ? (isCredit ? ArrowDownLeft : ArrowUpRight) : CreditCard}
      title={isLedger ? (item.description || 'Transaction') : getPaymentDescription(item)}
      meta={[!isLedger && !isCompletedPayment(item) ? (paymentStatus || 'Status unavailable').replace(/_/g, ' ') : null, timestamp].filter(Boolean).join(' · ') || null}
      trailing={<RowTrailingValue primary={signedAmount !== 'Unavailable'}><span className={signedAmount === 'Unavailable' ? undefined : getWalletAmountTone({isLedger,transactionType:ledgerType,amount})}>{signedAmount}</span></RowTrailingValue>}
      selectable
      selected={selected}
      selectionMode={selectionMode}
      onToggleSelect={onToggleSelect}
      onLongPress={onLongPress}
    />
  );
};

export const MobileWalletActivity = ({
  activeTab,
  controller,
  search,
  onSearchCommit,
  onOpenFilters,
  filterSheetOpen,
  onOpenStats,
  statsOpen,
  isFetching,
  isLoadingMore,
  errorMessage,
  hasLoaded,
  onRefresh,
  loading,
  hasMore,
  onClearFilters,
  tabs,
  selectionBar,
  children,
}) => (
  <section className="px-4">
    {tabs}
    <SearchRow
      placeholder={activeTab === 'ledger' ? 'Search transactions...' : 'Search patient payments...'}
      search={search}
      onSearchCommit={onSearchCommit}
      entityLabel={activeTab === 'ledger' ? 'transactions' : 'patient payments'}
      onOpenFilters={onOpenFilters}
      filterSheetOpen={filterSheetOpen}
      hasFilter={controller.hasFilter}
      onOpenStats={onOpenStats}
      statsOpen={statsOpen}
      statsLabel="Open payment analytics"
    />
    <UpdatingPillRow show={Boolean(isFetching) && !isLoadingMore} />

    {selectionBar}

    {errorMessage && hasLoaded && (
      <div className="mb-4 rounded-card bg-amber-500/10 p-4 text-amber-800 dark:text-amber-200">
        <p className="text-sm font-semibold">Payments did not refresh</p>
        <p className="mt-1 text-xs opacity-80">Showing the last loaded payment activity.</p>
        <button
          type="button"
          onClick={onRefresh}
          className="mt-3 h-9 rounded-inner bg-amber-500/10 px-4 text-xs font-semibold active:scale-[0.96]"
        >
          Try again
        </button>
      </div>
    )}

    {children}

    <div ref={controller.observerTarget} className="flex min-h-[64px] items-center justify-center">
      {isLoadingMore && controller.items.length > 0 && <MobileListLoadingMore />}
      {!loading && !isLoadingMore && hasMore && (
        <MobileListLoadMore armed={controller.armed} onRequest={controller.requestLoad} labelTone="plain" />
      )}
      {!loading && !hasMore && controller.items.length > 0 && (
        <MobileListEnd label="End of loaded payment activity" />
      )}
    </div>

    {!loading && controller.items.length === 0 && (
      <MobileListEmpty
        icon={activeTab === 'ledger' ? History : ShieldCheck}
        label={controller.activityBlocked
          ? `${activeTab === 'ledger' ? 'Transactions' : 'Patient payments'} unavailable`
          : controller.normalizedSearch
            ? `No matching ${activeTab === 'ledger' ? 'transactions' : 'patient payments'}`
            : controller.hasFilter
              ? `No ${activeTab === 'ledger' ? 'transactions' : 'patient payments'} match these filters`
              : activeTab === 'ledger'
                ? 'No transactions yet'
                : 'No patient payments yet'}
        reason={controller.activityBlocked
          ? 'error'
          : controller.normalizedSearch
            ? 'search'
            : controller.hasFilter
              ? 'filtered'
              : 'empty'}
        hint={controller.activeUnavailable
          ? 'This payment activity is not available for the current account.'
          : controller.activeFailed
            ? 'Retry to load this payment activity.'
          : controller.normalizedSearch
            ? `No loaded activity matches "${search}".`
            : controller.hasFilter
              ? 'Clear filters to view the loaded activity.'
              : 'Payment activity will appear here after it is recorded.'}
        onRecover={controller.activeFailed
          ? onRefresh
          : controller.normalizedSearch
            ? () => onSearchCommit('')
            : controller.hasFilter
              ? onClearFilters
              : undefined}
        recoverLabel={controller.activeFailed
          ? 'Try Again'
          : controller.normalizedSearch
            ? 'Clear Search'
            : controller.hasFilter
              ? 'Clear Filters'
              : undefined}
        labelTone="plain"
      />
    )}
  </section>
);
