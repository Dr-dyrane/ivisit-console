import { navigationIdentity } from './navigationIdentity';
import {
  Activity,
  Ambulance,
  BarChart3,
  HelpCircle,
  MapPin,
  Settings,
  Users,
  Wallet,
} from 'lucide-react';

export const consoleModuleRailItems = {
  today: { id: 'today', icon: navigationIdentity('/').icon, label: 'Today', path: '/' },
  requests: { id: 'requests', icon: navigationIdentity('/emergencies').icon, label: 'Requests', path: '/emergencies' },
  staff: { id: 'staff', icon: navigationIdentity('/doctors').icon, label: 'Roster', path: '/doctors' },
  payments: { id: 'payments', icon: navigationIdentity('/wallet').icon, label: 'Payments', path: '/wallet' },
  help: { id: 'help', icon: navigationIdentity('/support-tickets').icon, label: 'Help', path: '/support-tickets' },
  map: { id: 'map', icon: navigationIdentity('/map').icon, label: 'Live Map', path: '/map' },
  settings: { id: 'settings', icon: navigationIdentity('/settings').icon, label: 'Settings', path: '/settings' },
  statistics: { id: 'statistics', icon: navigationIdentity('/analytics').icon, label: 'Stats', path: '/analytics' },
};

export const consoleModuleRailSlots = {
  admin: ['today', 'requests', 'staff', 'payments', 'help'],
  org_admin: ['today', 'requests', 'staff', 'payments', 'help'],
  dispatcher: ['today', 'requests', 'map', 'settings'],
  provider: ['today', 'requests', 'help'],
  driver: ['today', 'requests', 'help'],
  sponsor: ['today', 'statistics'],
  viewer: ['today'],
};

export function getConsoleModuleRailItems(roleKind = 'viewer') {
  const slots = consoleModuleRailSlots[roleKind] || consoleModuleRailSlots.viewer;
  return slots.map((slot) => consoleModuleRailItems[slot]);
}
