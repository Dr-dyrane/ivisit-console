import { isValidUUID } from '../../lib/utils';
import { checkRouteAccess } from '../../config/routes';
import { scheduledCareRelease } from '../../config/scheduledCareRelease';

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

// Exact suffixes and actions in App's trusted emergency event RPCs.
const isCanonicalEmergencyKey = (notification, id) => {
  const suffix = notification.event_key.slice(`emergency_request:${id}:`.length);
  const simpleActions = {
    created: 'view_emergency',
    arrival_acknowledged: 'view_emergency_assignment',
    bed_accepted: 'view_emergency_request',
    bed_completed: 'view_emergency_visit',
    cancelled_by_operator: 'view_emergency_request',
  };
  if (simpleActions[suffix]) return simpleActions[suffix] === notification.action_type;
  const payment = /^payment:([^:]+):cash_approval_required$/.exec(suffix);
  if (payment) return notification.action_type === 'approve_cash_payment' && isValidUUID(payment[1]) &&
    [notification.action_data?.paymentId, notification.metadata?.paymentId].every(value => value == null || value === payment[1]);
  const assignment = /^assignment:([^:]+):(offered|released|accepted|arrived|completed|cancelled_by_operator|cancelled_by_patient)$/.exec(suffix);
  if (!assignment) return false;
  const actions = {
    offered: 'respond_emergency_offer', released: 'track_emergency', accepted: 'track_emergency',
    arrived: 'acknowledge_responder_arrival', completed: 'view_emergency_visit',
    cancelled_by_operator: 'view_emergency_assignment', cancelled_by_patient: 'view_emergency_assignment',
  };
  return actions[assignment[2]] === notification.action_type &&
    (isValidUUID(assignment[1]) || (assignment[1] === 'none' && assignment[2].startsWith('cancelled_'))) &&
    [notification.action_data?.assignmentId, notification.metadata?.assignmentId].every(value => value == null || value === assignment[1]);
};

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
    if (notification.event_key != null) {
      if (typeof notification.event_key !== 'string') return null;
      const keyMatch = /^payment:([^:]+):status:(completed|failed|declined|refunded)$/.exec(notification.event_key);
      if (!keyMatch || keyMatch[1] !== id || notification.target_id !== id ||
          (notification.metadata?.paymentId != null && notification.metadata.paymentId !== id)) return null;
    }
    if (typeof id !== 'string' || !isValidUUID(id) || keys.some((value) => value !== id)) return null;
    return `/wallet?tab=payments&id=${encodeURIComponent(id)}&receipt=1`;
  }

  // Only a canonical owner-scoped support lifecycle event opens a ticket.
  if (notification.action_type === 'view_ticket') {
    if (notification.type !== 'support' || typeof notification.event_key !== 'string') return null;
    const match = /^support_ticket:([^:]+):status:(open|in_progress|resolved|closed):[0-9]+$/.exec(notification.event_key);
    const id = notification.target_id;
    if (!match || !isValidUUID(id) || match[1] !== id ||
        notification.action_data?.id !== id || notification.action_data?.ticketId !== id ||
        notification.metadata?.ticketId !== id || notification.metadata?.status !== match[2] ||
        notification.metadata?.eventName !== 'support.status.' + match[2]) return null;
    return '/support-tickets?id=' + encodeURIComponent(id) + '&notification=1';
  }

  // App booking/transition producers target the scheduled-visit receiver.
  // Consult messages retain their existing read-only visit handoff; the
  // Console has no App-owned chat command. Never fallback to visit history.
  if (notification.event_key != null && notification.type === 'visit') {
    if (!scheduledCareRelease.scheduledVisitReads || typeof notification.event_key !== 'string') return null;
    const id = notification.target_id;
    const matchingVisit = [notification.action_data?.id, notification.action_data?.visitId,
      notification.metadata?.visitId].every(value => value == null || value === id);
    if (typeof id !== 'string' || !isValidUUID(id) || !matchingVisit) return null;
    if (notification.action_type === 'view_scheduled_visit') {
      const keyMatch = /^scheduled_visit:([^:]+):(?:booked:(?:patient|clinician)|transition:([^:]+)(?::reassigned)?)$/.exec(notification.event_key);
      if (!keyMatch || keyMatch[1] !== id || (keyMatch[2] && (!isValidUUID(keyMatch[2]) ||
          (notification.metadata?.transitionEventId && notification.metadata.transitionEventId !== keyMatch[2])))) return null;
    } else if (notification.action_type === 'open_async_consult') {
      const keyMatch = /^async_consult_message:([^:]+):received$/.exec(notification.event_key);
      if (!keyMatch || !isValidUUID(keyMatch[1]) || keyMatch[1] !== notification.action_data?.messageId ||
          (notification.metadata?.messageId && notification.metadata.messageId !== keyMatch[1])) return null;
    } else return null;
    return `/visits?id=${encodeURIComponent(id)}&source=scheduled`;
  }

  const actionPath = notificationRouteByActionType[notification.action_type];
  // Trusted App emergency producers carry the SAME request UUID in their
  // event key, target, action data and metadata. Never open a different record
  // from conflicting or malformed keyed data. Legacy unkeyed rows preserve
  // compatibility with previous display/target ID formats.
  if (notification.event_key != null) {
    if (notification.type !== 'emergency' || actionPath !== EMERGENCY_ROUTE ||
        typeof notification.event_key !== 'string') return null;
    const keyMatch = /^emergency_request:([^:]+):/.exec(notification.event_key);
    const ids = [keyMatch?.[1], notification.target_id, notification.action_data?.id,
      notification.action_data?.requestId, notification.metadata?.requestId];
    const id = ids[0];
    if (typeof id !== 'string' || !isValidUUID(id) || notification.target_id !== id ||
        ids.some((value) => value != null && value !== id) || !isCanonicalEmergencyKey(notification, id)) return null;
    return `${EMERGENCY_ROUTE}?id=${encodeURIComponent(id)}`;
  }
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

// The same role/persona gate used by the menu and routes must also guard the
// Open affordance. Record-level authorization remains the destination's duty.
export const filterNotificationDestination = (destination, profile) => {
  if (typeof destination !== 'string' || !profile?.role) return null;
  const path = destination.split('?')[0];
  if (!checkRouteAccess(path, profile)) return null;
  if (['org_admin', 'dispatcher'].includes(profile.role)) {
    const scope = profile.organization_scope;
    if (!profile.organization_id || scope?.state !== 'ready' ||
        scope.organizationId !== profile.organization_id) return null;
  }
  return filterPaymentNotificationDestination(filterHospitalNotificationDestination(destination, profile), profile);
};
