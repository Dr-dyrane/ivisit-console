import { canonicalizeEmergencyStatus } from '../../../utils/emergencyStatus';

// This is evidence of the committed action, not authorization to act on a
// stale or no-longer-visible request. Exact expected IDs come from the reviewed
// payment and request, not an inferred payment method or a cached row.
export function exactCashFulfillmentReceipt(result, request, kind, paymentId) {
  const bed = kind === 'approve_accept';
  if (!bed && kind !== 'approve_offer') return null;
  if (result?.success !== true || !request?.id || !paymentId
    || result.request_id !== request.id || result.payment_id !== paymentId
    || result.service_type !== (bed ? 'bed' : 'ambulance')
    || request.service_type !== result.service_type
    || result.outcome !== (bed ? 'bed_accepted' : 'offer_sent')
    || !(bed ? result.hospital_id : result.assignment_id)) return null;
  return { requestId: result.request_id, paymentId, kind,
    hospitalId: bed ? result.hospital_id : null,
    assignmentId: bed ? null : result.assignment_id };
}

export function cashReceiptReadback(receipt, snapshot) {
  if (!receipt || snapshot?.id !== receipt.requestId) return null;
  const bed = receipt.kind === 'approve_accept';
  if (snapshot.service_type !== (bed ? 'bed' : 'ambulance')) return null;
  const status = canonicalizeEmergencyStatus(snapshot.status, null);
  if (status === 'cancelled' || status === 'payment_declined'
     || (snapshot.payment_id && snapshot.payment_id !== receipt.paymentId)
     || ['refunded','failed','declined'].includes(snapshot.payment_status)) return 'changed';
  if (bed && ['accepted','arrived','completed'].includes(status)
      && snapshot.hospital_id === receipt.hospitalId) return 'confirmed';
  if (!bed && ['in_progress','accepted','arrived','completed'].includes(status)
      && snapshot.current_responder_assignment_id === receipt.assignmentId) return 'confirmed';
  // A responder offer can expire or be replaced after the committed receipt.
  if (!bed && ['accepted','arrived','completed'].includes(status)) return 'changed';
  return null;
}

export const cashReceiptMessage = receipt => receipt.kind === 'approve_accept'
  ? 'Cash approved and bed accepted. Refresh request details before the next action.'
  : 'Cash approved and responder offer sent. Refresh request details before the next action.';
