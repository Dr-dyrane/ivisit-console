import { isValidUUID } from '../../lib/utils';

const EMERGENCY_ROUTE = '/emergencies';

const notificationRouteByActionType = {
  acknowledge_responder_arrival: EMERGENCY_ROUTE,
  approve_cash_payment: EMERGENCY_ROUTE,
  respond_emergency_offer: EMERGENCY_ROUTE,
  track_emergency: EMERGENCY_ROUTE,
  view_emergency: EMERGENCY_ROUTE,
  view_emergency_assignment: EMERGENCY_ROUTE,
  view_emergency_request: EMERGENCY_ROUTE,
  view_emergency_visit: EMERGENCY_ROUTE,
};

const notificationRouteByType = {
  ambulance: '/ambulances',
  doctor: '/doctors',
  hospital: '/hospitals',
  visit: '/visits',
  emergency: EMERGENCY_ROUTE,
  emergency_request: '/emergencies',
};

const readFirstString = (candidates) => (
  candidates.find((candidate) => typeof candidate === 'string' && candidate.trim())?.trim() || null
);

const readActionTargetId = (notification) => readFirstString([
  notification?.action_data?.requestId,
  notification?.action_data?.request_id,
  notification?.action_data?.id,
  notification?.action_data?.targetId,
  notification?.action_data?.target_id,
]);

const readCompatibilityTargetId = (notification) => {
  const candidates = [
    notification?.target_id,
    notification?.metadata?.targetId,
    notification?.metadata?.target_id,
    notification?.action_data?.targetId,
    notification?.action_data?.target_id,
  ];

  return readFirstString(candidates);
};

export const resolveNotificationDestination = (notification) => {
  if (!notification || notification.action_type === 'deleted') return null;

  // Payment events can carry both request and payment UUIDs. Never treat
  // the request UUID as the payment receipt key, and reject conflicting keys.
  if (notification.action_type === 'view_payment') {
    if (notification.type !== 'payment') return null;
    const keys = [
      notification.target_id,
      notification.action_data?.paymentId,
      notification.action_data?.id,
    ].filter((value) => value != null);
    const id = keys[0];
    if (typeof id !== 'string' || !isValidUUID(id) || keys.some((value) => value !== id)) return null;
    return `/wallet?tab=payments&id=${encodeURIComponent(id)}&receipt=1`;
  }

  const actionPath = notificationRouteByActionType[notification.action_type];
  const basePath = actionPath || notificationRouteByType[notification.type];
  const prefersActionData = Boolean(actionPath) || notification.type === 'emergency';
  const targetId = prefersActionData
    ? readActionTargetId(notification) || readCompatibilityTargetId(notification)
    : readCompatibilityTargetId(notification);
  if (!basePath || !targetId) return null;

  return `${basePath}?id=${encodeURIComponent(targetId)}`;
};


// A user's historic event can remain visible without suggesting an operation
// they cannot open. Hospital management is limited to platform admins or
// the actor's validated organization facilities; other event routes stay
// unchanged pending their own workflow audit.
export const filterHospitalNotificationDestination = (destination, profile) => {
  if (typeof destination !== 'string' || !destination.startsWith('/hospitals?')) return destination;
  if (profile?.role === 'admin') return destination;
  const scope = profile?.organization_scope;
  if (profile?.role !== 'org_admin' || scope?.state !== 'ready' ||
      !profile.organization_id || scope.organizationId !== profile.organization_id) return null;
  const facilityId = new URLSearchParams(destination.split('?')[1]).get('id');
  return Array.isArray(scope.facilityIds) && scope.facilityIds.includes(facilityId) ? destination : null;
};

// The canonical payment notification belongs only to the payment owner, not
// every payment operator. An owner who also has Console finance access may
// open an exact scoped receipt; the Payments route must independently reject
// a missing or out-of-scope ID (never fall back to another payment).
export const filterPaymentNotificationDestination = (destination, profile) => {
  if (typeof destination !== 'string' || !destination.startsWith('/wallet?')) return destination;
  if (profile?.role === 'admin') return destination;
  const scope = profile?.organization_scope;
  return profile?.role === 'org_admin' && profile.organization_id &&
    scope?.state === 'ready' && scope.organizationId === profile.organization_id
    ? destination : null;
};
