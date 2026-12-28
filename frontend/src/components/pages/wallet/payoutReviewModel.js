import { isValidUUID } from '../../../lib/utils';

// Review-only policy: the deployed authority is not yet proven. A live account
// must never reach this workflow, regardless of balance or role.
export const canReviewOrganizationPayout = ({ demo, orgAdmin, admin, actorId, organizationId }) =>
  demo === true && orgAdmin === true && admin === false &&
  isValidUUID(actorId) && isValidUUID(organizationId);

export const parsePayoutCents = value => {
  const text = String(value ?? '').trim();
  if (!/^\d+(?:\.\d{1,2})?$/.test(text)) return null;
  const [whole, fraction = ''] = text.split('.');
  const cents = Number(whole) * 100 + Number(fraction.padEnd(2, '0'));
  return Number.isSafeInteger(cents) && cents > 0 ? cents : null;
};

export const getDemoAvailableCents = (wallet, readState) => {
  if (readState?.wallet !== 'ready' || wallet?.currency?.toUpperCase() !== 'USD') return null;
  if (wallet.balance == null || String(wallet.balance).trim() === '') return null;
  if (Number(wallet.balance) === 0) return 0;
  return parsePayoutCents(wallet.balance);
};

// In-memory synthetic receipt follows the existing request-ID/receipt service
// contract. No service import, provider request or live wallet mutation.
export const createDemoPayoutReceipt = ({ amountCents, requestId, organizationId }) => {
  if (!Number.isSafeInteger(amountCents) || amountCents <= 0 ||
      !isValidUUID(requestId) || !isValidUUID(organizationId)) return null;
  return { success: true, request_id: requestId, organization_id: organizationId,
    amount: amountCents / 100, currency: 'usd', status: 'pending', payout_id: null,
    reconciliation_required: true, simulated: true };
};

export const resolveDemoPayoutReceipt = (receipt, status) =>
  receipt?.simulated === true && receipt.status === 'pending' && ['paid','failed'].includes(status)
    ? { ...receipt, status, reconciliation_required: false } : receipt;
