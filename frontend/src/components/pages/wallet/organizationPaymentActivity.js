// An organization receipt is a gross service payment, not a wallet-ledger credit.
// The canonical payment distribution trigger posts only non-cash net amounts
// to the organization wallet. Cash is physically collected by the organization;
// the cash approval receiver debits its wallet for the recorded platform fee.
// Organization actors may read scoped payment receipts but not wallet_ledger.
const knownAmount = value => value != null && String(value).trim() !== '' && Number.isFinite(Number(value));
const methodKnown = value => ['cash','card','wallet'].includes(String(value || '').toLowerCase());
const currencyKnown = value => /^[A-Z]{3}$/i.test(value || '');

export const isOrganizationReceipt = payment => {
  const isTopUp = payment?.metadata?.is_top_up;
  return Boolean(payment?.organization_id && payment?.emergency_request_id &&
    ![true,'true'].includes(isTopUp) &&
    payment.status === 'completed' && methodKnown(payment.payment_method) &&
    currencyKnown(payment.currency) && knownAmount(payment.amount) && Number(payment.amount) >= 0);
};

// Preserve the original payment ID on receipt rows and use a distinct local ID
// for fee detail. No fabricated ledger entries, no derived fee from percentages,
// no changes to original payments, and no fee settlement assertion for a pending
// or refunded payment. A fee row shows what the completed receipt records;
// it is not a reconciliation proof or an additional wallet debit for card.
export const projectOrganizationPaymentActivity = (payments = []) => {
  const seen = new Set();
  return payments.flatMap(payment => {
  if (payment.id && seen.has(payment.id)) return [];
  if (payment.id) seen.add(payment.id);
  if (!isOrganizationReceipt(payment)) return [{ ...payment, activity_type: 'other' }];
  const receipt = { ...payment, activity_type: 'receipt' };
  const fee = payment.ivisit_fee_amount;
  if (!knownAmount(fee) || Number(fee) <= 0 || Number(fee) > Number(payment.amount)) return [receipt];
  return [receipt, {
    ...payment, id: `${payment.id}:fee`, source_payment_id: payment.id,
    activity_type: 'fee', amount: Number(fee), original_amount: payment.amount,
  }];
  });
};

export const getOrganizationPaymentGroup = payment => ({
  receipt: 'Credits · Patient receipts',
  fee: 'Debits · iVisit fees',
  other: 'Other payment activity',
})[payment?.activity_type] || null;

export const getPaymentActivityDirection = payment => ({
  receipt: 'credit', fee: 'debit',
})[payment?.activity_type] || null;

export const groupOrganizationPaymentActivity = (items = [], getPayment = item => item) =>
  ['Credits · Patient receipts','Debits · iVisit fees','Other payment activity'].map(label => ({
    key:label,label,items:items.filter(item => getOrganizationPaymentGroup(getPayment(item)) === label),
  })).filter(group=>group.items.length);
