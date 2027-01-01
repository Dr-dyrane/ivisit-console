import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import { getWalletActivityPresentation } from './walletPresentation';
import { FadingText } from '../../ui/FadingText';
import { TableTimestamp } from '../../console/TableTimestamp';
import React from 'react';
import {
  ArrowRight,
  History,
  ShieldCheck,
} from 'lucide-react';
import { Checkbox } from '../../ui/checkbox';
import { ListRowShell, SheetToolbar, SortableColumnHeader } from '../../console/ActivitySheet';
import { StatusPill } from '../../console/primitives';
import { hasWalletFilters, titleCase } from './walletPageModel';
import {
  getPaymentStatusTone,
  PAYMENT_GRID_COLS_SELECT,
} from './walletPresentation';

export const PaymentsActivityTabs = ({activeTab, canReadLedger, setActiveTab}) => !canReadLedger ? null : (
    <div
      className="grid max-w-lg grid-cols-2 gap-1 rounded-inner surface-control p-1"
      role="tablist"
      aria-label="Payment activity source"
    >
      {[
        { id: 'ledger', label: 'Transaction History', icon: History },
        { id: 'payments', label: 'Patient Payments', icon: ShieldCheck },
      ].map((item) => {
        const Icon = item.icon;
        const active = activeTab === item.id;
        return (
          <button
            key={item.id}
            type="button"
            role="tab"
            onClick={() => setActiveTab(item.id)}
            className={`flex min-h-10 flex-1 items-center justify-center gap-2 rounded-button px-3 text-sm font-semibold transition-all active:scale-[0.98] ${active ? 'bg-[var(--ds-surface-3)] text-foreground' : 'text-muted-foreground hover:text-foreground'}`}
            aria-selected={active}
          >
            <Icon className="h-4 w-4" />
            <span>{item.label}</span>
          </button>
        );
      })}
    </div>
);
export const PaymentsToolbar = ({
  activeTab,
  loading,
  isFetching,
  onRefresh,
  search,
  onSearchCommit,
  filters,
  filterSheetOpen,
  onOpenFilters,
}) => (
    <SheetToolbar
      searchValue={search}
      onSearchCommit={onSearchCommit}
      searchPlaceholder={activeTab === 'ledger' ? 'Search transactions...' : 'Search patient payments...'}
      searchTestId="payments-sheet-search"
      onRefresh={onRefresh}
      refreshing={loading || isFetching}
      refreshNoun="payments"
      onOpenFilters={onOpenFilters}
      filterSheetOpen={filterSheetOpen}
      filtersActive={hasWalletFilters(filters)}
    />
);

PaymentsToolbar.directorySearch = true;

export const PaymentsListHeader = ({ sortConfig, onSort, allSelected, someSelected, onSelectAll }) => (
  <div className={`grid ${PAYMENT_GRID_COLS_SELECT} items-center gap-2 px-4 pb-3 pt-2 text-[10px] font-semibold uppercase tracking-[0.14em] text-muted-foreground`}>
    <Checkbox
      checked={someSelected ? 'indeterminate' : allSelected}
      onCheckedChange={onSelectAll}
      onClick={(event) => event.stopPropagation()}
      aria-label={allSelected ? 'Clear payment selection' : 'Select all visible payment records'}
      className="h-4 w-4"
    />
    <span>Activity</span>
    <span>Status</span>
    <span>Facility</span>
    <SortableColumnHeader label="Time" sortKey="created_at" sortConfig={sortConfig} onSort={onSort} />
    <span className="min-w-0 text-right">Amount</span>
    <span className="justify-self-end text-right">Action</span>
  </div>
);

export const PaymentRow = ({
  item,
  activeTab,
  selected,
  checked,
  onFocus,
  onOpen,
  onToggleSelect,
  onSelectClick,
  formatCurrency,
  walletCurrency,
  formatPaymentMethod,
  formatPaymentDescription,
}) => {
  const isPayment = activeTab === 'payments';
  const paymentStatus = String(item.status || '').toLowerCase();
  const presentation = getWalletActivityPresentation({item,isLedger:!isPayment,walletCurrency,formatCurrency});
  const {isCredit,icon:Icon,label:amountLabel,orbClass:tone,amountTone} = presentation;
  const label = isPayment ? titleCase(paymentStatus || 'unknown') : titleCase(item.transaction_type || 'transaction');
  const description = isPayment ? formatPaymentDescription(item) : item.description || 'Transaction';
  const subline = isPayment
    ? item.emergency_requests?.hospitals?.name || `ID: ${(item.source_payment_id || item.id)?.slice(0, 8) || 'payment'}`
    : `Ref: ${item.reference_id?.slice(0, 8) || 'N/A'}`;
  const statusTone = getPaymentStatusTone({ isPayment, status: paymentStatus, isCredit });

  return (
    <ListRowShell
      id={item.id}
      dataAttrName="data-payment-row"
      ariaLabel={`${description}, ${amountLabel}, ${label}`}
      gridCols={PAYMENT_GRID_COLS_SELECT}
      selected={selected}
      onFocus={onFocus}
      onOpen={onOpen}
    >
      <Checkbox
        checked={checked}
        onCheckedChange={(value) => onToggleSelect(item.id, value)}
        onClick={(event) => {
          onSelectClick(event);
          event.stopPropagation();
        }}
        aria-label={checked ? `Deselect ${description}` : `Select ${description}`}
        className="h-4 w-4"
      />
      <div className="flex min-w-0 items-center gap-3">
        <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-pill ${tone}`}>
          <span className="relative inline-flex"><SpatialRecordGlyph kind={isPayment ? 'payment' : 'wallet'} icon={Icon} size={38}/><Icon size={14} strokeWidth={3} className="absolute left-0 top-0 text-current bg-background rounded-pill" aria-hidden="true"/></span>
        </span>
        <span className="min-w-0">
          <FadingText title={description} className="block text-[15px] font-semibold text-foreground">{description}</FadingText>
          <FadingText title={subline} className="mt-1 block text-xs text-muted-foreground">{subline}</FadingText>
        </span>
      </div>

      <div className="min-w-0">
        <StatusPill label={label} className={statusTone} />
        {isPayment && <p className="mt-1 text-xs text-muted-foreground">{formatPaymentMethod(item)}</p>}
      </div>

      <div title={item.emergency_requests?.hospitals?.name} className="min-w-0 truncate text-xs font-medium text-muted-foreground">
        {isPayment ? item.emergency_requests?.hospitals?.name || 'Facility unavailable' : 'Account wallet'}
      </div>

      <TableTimestamp value={item.created_at} prefix="payment"/>

      <div className="min-w-0 text-right">
        <div className={`text-sm tabular-nums break-words ${amountLabel === "Unavailable" ? "text-muted-foreground" : amountTone}`}>
          {amountLabel}
        </div>
      </div>

      <span className="min-w-0 justify-self-end inline-flex h-9 items-center gap-1 rounded-pill bg-background/45 px-1.5 text-[11px] font-semibold text-muted-foreground shadow-sm transition-all group-hover:bg-foreground group-hover:text-background">
        {isPayment ? 'Receipt' : 'Details'}
        {isPayment && <ArrowRight className="h-3.5 w-3.5 shrink-0" />}
      </span>
    </ListRowShell>
  );
};
