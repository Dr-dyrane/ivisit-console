/** Cash fulfillment is one emergency decision regardless of the entry surface.
 * Scheduled/visit-only payments are not emergency payments and never combine.
 */
export const shouldCombineEmergencyCashApproval = (request, liveEnabled, demoEnabled) =>
  Boolean((liveEnabled || demoEnabled) && ['bed', 'ambulance'].includes(request?.service_type));

export const isEmergencyCashPaymentPair = (request, payment) =>
  Boolean(request?.id && payment?.id && payment.emergency_request_id === request.id);
