export const paymentToneClass = {
  success: 'bg-emerald-500/10 text-emerald-700 shadow-e2 dark:bg-emerald-300/15 dark:text-emerald-100',
  warning: 'bg-amber-500/10 text-amber-700 shadow-e2 dark:bg-amber-300/15 dark:text-amber-100',
  danger: 'bg-destructive/10 text-destructive shadow-e2',
  info: 'bg-sky-500/10 text-sky-700 shadow-e2 dark:bg-sky-300/15 dark:text-sky-100',
  muted: 'bg-foreground/[0.055] text-muted-foreground shadow-e2 dark:bg-white/[0.06] dark:text-slate-200',
};

export const PAYMENT_GRID_COLS_SELECT = 'grid-cols-[28px_minmax(180px,1.35fr)_minmax(110px,0.75fr)_minmax(110px,0.8fr)_108px_124px_78px]';

export const getPaymentStatusTone = ({ isPayment, status, isCredit }) => {
  if (!isPayment) return isCredit ? paymentToneClass.success : paymentToneClass.muted;
  if (status === 'completed') return paymentToneClass.success;
  if (status === 'failed' || status === 'declined') return paymentToneClass.danger;
  if (status === 'refunded') return paymentToneClass.info;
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

// Only an actual positive ledger credit is a green incoming amount; payment
// lifecycle completion does not establish transaction direction.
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
  refunded:'text-sky-700 dark:text-sky-200',
})[status] || 'text-muted-foreground';
