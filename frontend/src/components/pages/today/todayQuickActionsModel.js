import { getAccessibleNav } from '../../../config/navigation';
import { getProtectedRoutesForRole } from '../../../config/routes';

const QUICK_ACTIONS = {
  admin: [
    ['/hospitals', 'Hospitals', 'Beds and facilities'],
    ['/ambulances', 'Ambulances', 'Manage fleet'],
    ['/pricing', 'Service pricing', 'View rates'],
    ['/emergencies', 'Requests', 'Review care requests'],
  ],
  org_admin: [
    ['/hospitals', 'Hospitals', 'Beds and facilities'],
    ['/ambulances', 'Ambulances', 'Manage fleet'],
    ['/pricing', 'Service pricing', 'View rates'],
    ['/emergencies', 'Requests', 'Review care requests'],
  ],
  dispatcher: [
    ['/emergencies', 'Requests', 'Review assigned work'],
    ['/map', 'Live map', 'Track reported locations'],
  ],
  provider: [
    ['/emergencies', 'Requests', 'Review care requests'],
    ['/visits', 'Visits', 'Scheduled care'],
    ['/support-tickets', 'Support', 'Get help'],
  ],
  pharmacy: [
    ['/emergencies', 'Requests', 'Review available requests'],
    ['/support-tickets', 'Support', 'Get help'],
    ['/settings', 'Settings', 'Your account'],
  ],
  driver: [
    ['/emergencies', 'Requests', 'Your assigned work'],
    ['/map', 'Live map', 'Track reported locations'],
    ['/support-tickets', 'Support', 'Get help'],
  ],
  sponsor: [
    ['/analytics', 'Stats', 'Review impact'],
    ['/settings', 'Settings', 'Your account'],
  ],
  viewer: [['/settings', 'Settings', 'Your account']],
};

const RESPONDER_TYPES = new Set(['driver', 'paramedic', 'ambulance', 'ambulance_service']);

/** A discoverable entry point only, never a new permission or domain data owner. */
export function getTodayQuickActions(profile) {
  if (!profile?.role) return [];
  const role = profile.role;
  if (role === 'org_admin' && !profile.organization_id) return [];
  const persona = role === 'provider' && RESPONDER_TYPES.has(profile.provider_type) ? 'driver' : role === 'provider' && profile.provider_type === 'pharmacy' ? 'pharmacy' : role;
  const requested = QUICK_ACTIONS[persona] || [];
  const nav = getAccessibleNav(profile);
  const accessible = [...nav.main, ...[nav.ops, nav.mgmt, nav.finance, nav.user].flatMap(group => group?.items || [])];
  const byPath = new Map(accessible.map(item => [item.path, item]));
  const protectedPaths = new Set(getProtectedRoutesForRole(role));
  return requested.flatMap(([path, label, detail]) => {
    const item = byPath.get(path);
    if (!item || !protectedPaths.has(path)) return [];
    return [{ id: item.id, path, icon: item.icon, label, detail }];
  });
}
