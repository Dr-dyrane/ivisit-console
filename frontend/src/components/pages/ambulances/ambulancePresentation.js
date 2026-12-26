import {
  AlertCircle,
  Ambulance,
} from 'lucide-react';
import { getAmbulanceStatusIcon } from '../../../constants/ambulanceStatus';

export const ambulanceToneClass = {
  ready: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200',
  active: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-200',
  attention: 'bg-amber-500/10 text-amber-700 dark:text-amber-200',
  muted: 'bg-muted/40 text-muted-foreground',
  danger: 'bg-destructive/12 text-destructive',
};

export const ambulanceStateOptions = [
  {
    id: 'all',
    label: 'Fleet',
    icon: Ambulance,
    colorClass: 'text-sky-600 dark:text-sky-200',
    activeClass: 'bg-sky-500/10 text-sky-800 shadow-e2 dark:text-sky-100',
  },
  {
    id: 'available',
    label: 'Available',
    icon: getAmbulanceStatusIcon('available'),
    colorClass: 'text-emerald-600 dark:text-emerald-200',
    activeClass: 'bg-emerald-500/10 text-emerald-800 shadow-e2 dark:text-emerald-100',
  },
  {
    id: 'on_route',
    label: 'En route',
    icon: getAmbulanceStatusIcon('on_route'),
    colorClass: 'text-amber-600 dark:text-amber-200',
    activeClass: 'bg-amber-500/10 text-amber-800 shadow-e2 dark:text-amber-100',
  },
  {
    id: 'busy',
    label: 'Active',
    icon: getAmbulanceStatusIcon('busy'),
    colorClass: 'text-cyan-600 dark:text-cyan-200',
    activeClass: 'bg-cyan-500/10 text-cyan-800 shadow-e2 dark:text-cyan-100',
  },
  {
    id: 'maintenance',
    label: 'Service',
    icon: getAmbulanceStatusIcon('maintenance'),
    colorClass: 'text-amber-600 dark:text-amber-200',
    activeClass: 'bg-amber-500/10 text-amber-800 shadow-e2 dark:text-amber-100',
  },
  // ADOPT-38: the dormant DB-domain states join the same selectPrimaryKpis
  // selection (no new pins; they surface data-driven or while active). Tones
  // mirror the shared status-pill vocabulary, which renders these muted.
  {
    id: 'returning',
    label: 'Returning',
    icon: getAmbulanceStatusIcon('returning'),
    colorClass: 'text-muted-foreground',
    activeClass: 'bg-muted/40 text-foreground shadow-e2',
  },
  {
    id: 'offline',
    label: 'Offline',
    icon: getAmbulanceStatusIcon('offline'),
    colorClass: 'text-muted-foreground',
    activeClass: 'bg-muted/40 text-foreground shadow-e2',
  },
  {
    id: 'pending_approval',
    label: 'Pending',
    icon: getAmbulanceStatusIcon('pending_approval'),
    colorClass: 'text-muted-foreground',
    activeClass: 'bg-muted/40 text-foreground shadow-e2',
  },
];

export const AMBULANCE_KPI_IMPORTANCE = {
  all: 0,
  available: 1,
  on_route: 2,
  busy: 3,
  maintenance: 4,
  pending_approval: 5,
  returning: 6,
  offline: 7,
};

export const PINNED_AMBULANCE_STATE_IDS = ['available', 'on_route'];

export const AMBULANCE_GRID_COLS = 'grid-cols-[minmax(0,1.4fr)_minmax(78px,auto)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(68px,auto)_32px]';
export const AMBULANCE_GRID_COLS_SELECT = 'grid-cols-[28px_minmax(0,1.4fr)_minmax(78px,auto)_minmax(0,1fr)_minmax(0,0.8fr)_minmax(68px,auto)_32px]';

export const AMBULANCE_EMPTY_HEADINGS = {
  available: 'No available units',
  on_route: 'No en-route units',
  busy: 'No active units',
  maintenance: 'No units in service review',
  returning: 'No returning units',
  offline: 'No offline units',
  pending_approval: 'No units pending approval',
};

const signalIcons = {
  error: AlertCircle,
  service: getAmbulanceStatusIcon('maintenance'),
  active: getAmbulanceStatusIcon('busy'),
  available: getAmbulanceStatusIcon('available'),
  'en-route': getAmbulanceStatusIcon('en_route'),
  fleet: Ambulance,
  pending: getAmbulanceStatusIcon('pending_approval'),
  returning: getAmbulanceStatusIcon('returning'),
  offline: getAmbulanceStatusIcon('offline'),
};

export const resolveAmbulanceSignal = (signal) => ({
  ...signal,
  icon: signalIcons[signal.iconKey] || Ambulance,
});
