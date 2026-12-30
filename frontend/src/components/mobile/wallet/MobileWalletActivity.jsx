import { getWalletActivityPresentation, getPaymentMarkerTone } from '../../pages/wallet/walletPresentation';
import React from 'react';
import { DirectoryDisclosure } from '../../console/DirectoryDisclosure';
import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import {
  Check, Clock, X, CircleHelp, RotateCcw,
  History,
  LockKeyhole,
  ShieldCheck,
} from 'lucide-react';
import { formatRelativeTime } from '../../../utils/activityUtils';
import {
  getPaymentDescription,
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
            ? 'bg-[var(--ds-surface-3)] text-foreground'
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
    className="mb-3 grid grid-cols-2 gap-1 rounded-inner surface-control p-1"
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
  const presentation = getWalletActivityPresentation({item,isLedger,walletCurrency:wallet?.currency,formatCurrency});
  const {status:paymentStatus,label:signedAmount,orbClass,icon:Icon,amountTone} = presentation;
  const title = isLedger ? (item.description || 'Transaction') : getPaymentDescription(item);
  const direction = isLedger ? normalizedValue(item.transaction_type) : presentation.direction;
  const timestamp = item.created_at && Number.isFinite(Date.parse(item.created_at)) ? formatRelativeTime(item.created_at) : null;
  const PaymentMarker = ({completed:Check,pending:Clock,failed:X,declined:X,refunded:RotateCcw})[paymentStatus] || CircleHelp;
  const statusLabel = paymentStatus ? paymentStatus.replace(/_/g, ' ') : 'Status unavailable';

  return (
    <MobileListRow
      item={item}
      dataAttr="data-mobile-payment-row"
      onOpen={onOpen}
      ariaLabel={[title, signedAmount, direction, statusLabel, timestamp].filter(Boolean).join(', ')}
      roomy
      titleClassName="!text-sm"
      showStatusRail={false}
      fadeOverflow
      orbClass={orbClass}
      iconNode={<span className="relative inline-flex"><SpatialRecordGlyph kind={isLedger ? 'wallet' : 'payment'} icon={Icon} size={38}/><Icon size={14} strokeWidth={3} className="absolute left-0 top-0 text-current bg-background rounded-pill" aria-hidden="true"/></span>} spatialIdentity iconSize={38}
      orbMarker={!isLedger ? {status:paymentStatus||'unknown',label:statusLabel,icon:<PaymentMarker size={11} strokeWidth={2.7}/>,className:`bg-inherit ${getPaymentMarkerTone(paymentStatus)}`} : null}
      title={title}
      meta={timestamp}
      trailing={<RowTrailingValue primary={signedAmount !== 'Unavailable'}><span className={signedAmount === 'Unavailable' ? undefined : amountTone}>{signedAmount}</span></RowTrailingValue>}
      selectable
      selected={selected}
      selectionMode={selectionMode}
      onToggleSelect={onToggleSelect}
      onLongPress={onLongPress}
    />
  );
};

const activityHeadline = (tab, {activityBlocked, items}) => {
  const ledger = tab === 'ledger';
  if (activityBlocked) return ledger ? 'Transactions unavailable' : 'Patient payments unavailable';
  // A single receipt and its fee can produce two visible activity entries.
  const count = items.length;
  const noun = ledger ? (count === 1 ? 'transaction' : 'transactions')
    : (count === 1 ? 'payment activity entry' : 'payment activity entries');
  return count + ' loaded ' + noun;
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
    <DirectoryDisclosure
      headline={activityHeadline(activeTab, controller)}
      lead={{label:'Payment activity',tone:controller.activityBlocked ? 'muted' : 'primary'}}
      hasFilter={controller.hasFilter || Boolean(search)} subhead="">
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
    </DirectoryDisclosure>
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
