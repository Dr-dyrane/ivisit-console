import { ArrowDownLeft, ArrowUpRight, Banknote, CreditCard, History, Wallet } from 'lucide-react';
import { getPaymentActivityDirection } from './organizationPaymentActivity';
export const paymentToneClass = {
  success: 'bg-emerald-500/10 text-emerald-700 shadow-e2 dark:bg-emerald-300/15 dark:text-emerald-100',
  warning: 'bg-amber-500/10 text-amber-700 shadow-e2 dark:bg-amber-300/15 dark:text-amber-100',
  danger: 'bg-destructive/10 text-destructive shadow-e2',
  info: 'bg-sky-500/10 text-sky-700 shadow-e2 dark:bg-sky-300/15 dark:text-sky-100',
  muted: 'bg-foreground/[0.055] text-muted-foreground shadow-e2 dark:bg-white/[0.06] dark:text-slate-200',
};

export const PAYMENT_GRID_COLS_SELECT = 'grid-cols-[20px_minmax(0,1.6fr)_minmax(0,1fr)_minmax(0,0.85fr)_minmax(0,0.85fr)_minmax(0,1fr)_minmax(60px,0.7fr)]';

export const getPaymentStatusTone = ({ isPayment, status, isCredit }) => {
  if (!isPayment) return isCredit ? paymentToneClass.success : paymentToneClass.muted;
  if (status === 'completed') return paymentToneClass.success;
  if (status === 'failed' || status === 'declined') return paymentToneClass.danger;
  if (status === 'refunded') return paymentToneClass.muted;
  return status === 'pending' ? paymentToneClass.warning : paymentToneClass.muted;
};

export const getPaymentOrbTone = ({ isPayment, status, isCredit }) => {
  if (!isPayment) {
    return isCredit
      ? 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-100'
      : 'bg-foreground/[0.055] text-muted-foreground';
  }
  // A patient payment is an operational record, not an account credit.
  return 'bg-foreground/[0.055] text-muted-foreground';
};

// Positive ledger credits or a scoped, explicitly classified gross receipt are green.
// Payment completion alone does not establish a wallet credit.
export const getWalletAmountTone = ({ isLedger, transactionType, amount }) =>
  isLedger && String(transactionType || '').toLowerCase() === 'credit' && Number.isFinite(amount) && amount > 0
    ? 'font-semibold text-emerald-700 dark:text-emerald-200'
    : 'font-semibold text-foreground';

// Compact marker deliberately has no raised tile/shadow. Status never implies
// direction; the outer payment identity stays neutral.
export const getPaymentMarkerTone = status => ({
  completed:'text-emerald-700 dark:text-emerald-200',
  pending:'text-amber-700 dark:text-amber-200',
  failed:'text-destructive',
  declined:'text-destructive',
  refunded:'text-muted-foreground',
})[status] || 'text-muted-foreground';


// Shared direction/identity across all responsive record views. A completed
// platform-side payment alone does not establish wallet direction.
export const getWalletActivityPresentation = ({ item, isLedger, walletCurrency, formatCurrency }) => {
  const status = String(item?.status || '').toLowerCase();
  const ledgerType = String(item?.transaction_type || '').toLowerCase();
  const direction = isLedger ? (['credit','debit'].includes(ledgerType) ? ledgerType : null) : getPaymentActivityDirection(item);
  const isCredit = direction === 'credit';
  const amount = item?.amount == null || String(item.amount).trim() === '' ? NaN : Number(item.amount);
  const currency = isLedger ? walletCurrency : item?.currency;
  const sign = amount !== 0 && direction ? isCredit ? '+' : '-' : '';
  const label = Number.isFinite(amount) && /^[A-Z]{3}$/i.test(currency || '')
    ? sign + formatCurrency(sign ? Math.abs(amount) : amount, currency) : 'Unavailable';
  const method = String(item?.payment_method || '').toLowerCase();
  const icon = direction ? isCredit ? ArrowDownLeft : ArrowUpRight
    : isLedger ? History : method === 'cash' ? Banknote : method === 'wallet' ? Wallet : CreditCard;
  return {
    status, direction, isCredit, amount, currency, label, icon,
    orbClass: getPaymentOrbTone({isPayment: !isLedger && !direction, status, isCredit}),
    amountTone: label === 'Unavailable' ? 'text-muted-foreground'
      : getWalletAmountTone({isLedger: Boolean(direction), transactionType:direction, amount}),
  };
};
