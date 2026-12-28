import { filterNotificationDestination, resolveNotificationDestination } from '../notificationRoutes';

// A server-created, exact recipient event is an invalidation hint only. It
// must never become another notification producer, command, or record read.
export function getNotificationRefreshDomains(payload, recipientId, profile) {
  const row = payload?.new;
  if (payload?.eventType !== 'INSERT' || !row?.event_key || row.user_id !== recipientId ||
      !recipientId || profile?.id !== recipientId || row.dismissed_at) return [];
  const destination = filterNotificationDestination(resolveNotificationDestination(row), profile);
  if (!destination) return [];
  if (destination.startsWith('/emergencies?')) {
    const domains = ['emergency'];
    if (row.action_type === 'approve_cash_payment' &&
        ['admin', 'org_admin'].includes(profile.role)) domains.push('payments');
    return domains;
  }
  if (destination.startsWith('/support-tickets?')) return ['support'];
  if (destination.startsWith('/wallet?')) return ['payments'];
  if (destination.startsWith('/visits?') && row.action_type === 'view_scheduled_visit') return ['visits'];
  return [];
}

// The same event may be delivered twice by realtime; invalidate once within
// the connection, with a bounded replay history. Never retain user data.
export function refreshNotificationRelationships(payload, recipientId, profile, refreshedEvents, queryClient) {
  const domains = getNotificationRefreshDomains(payload, recipientId, profile);
  const eventKey = payload?.new?.event_key;
  if (!domains.length || refreshedEvents.has(eventKey)) return;
  refreshedEvents.add(eventKey);
  if (refreshedEvents.size > 100) refreshedEvents.delete(refreshedEvents.values().next().value);
  if (domains.includes('emergency')) void queryClient.invalidateQueries({ queryKey: ['emergency'] });
  if (domains.includes('visits')) void queryClient.invalidateQueries({ queryKey: ['visits','navigation-count'] });
  if (domains.includes('support')) void queryClient.invalidateQueries({ queryKey: ['support'] });
  if (domains.includes('payments')) window.dispatchEvent(new CustomEvent('paymentsDataChanged'));
}
