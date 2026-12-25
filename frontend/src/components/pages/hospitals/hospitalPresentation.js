import { hospitalStatusIdentity } from '../../../constants/hospitalStatusIdentity';
import { AlertCircle, Ambulance, BadgeCheck, Bed, Hospital, MapPin } from 'lucide-react';

export const hospitalStateOptions = [
  {
    id: 'all',
    label: 'All',
    icon: Hospital,
    countKey: 'total',
    tone: 'primary',
    colorClass: 'text-sky-600 dark:text-sky-200',
    activeClass: 'bg-sky-500/10 text-sky-800 shadow-e2 dark:text-sky-100',
  },
  {
    id: 'available',
    label: 'Available',
    icon: MapPin,
    countKey: 'available',
    tone: hospitalStatusIdentity('available').tone,
    colorClass: hospitalStatusIdentity('available').colorClass,
    activeClass: hospitalStatusIdentity('available').activeClass,
  },
  {
    id: 'full',
    label: 'Full',
    icon: Bed,
    countKey: 'full',
    tone: hospitalStatusIdentity('full').tone,
    colorClass: hospitalStatusIdentity('full').colorClass,
    activeClass: hospitalStatusIdentity('full').activeClass,
  },
  {
    id: 'busy',
    label: 'Busy',
    icon: Ambulance,
    countKey: 'busy',
    tone: hospitalStatusIdentity('busy').tone,
    colorClass: hospitalStatusIdentity('busy').colorClass,
    activeClass: hospitalStatusIdentity('busy').activeClass,
  },
  // ADOPT-35: sky mirrors the existing verified pill/badge grammar (BadgeCheck).
  {
    id: 'verified',
    label: 'Verified',
    icon: BadgeCheck,
    countKey: 'verified',
    tone: 'primary',
    colorClass: 'text-sky-600 dark:text-sky-200',
    activeClass: 'bg-sky-500/10 text-sky-800 shadow-e2 dark:text-sky-100',
  },
];

export const hospitalToneClass = {
  primary: 'bg-sky-500/10 text-sky-700 shadow-e2 dark:text-sky-200',
  clear: 'bg-emerald-500/10 text-emerald-700 shadow-e2 dark:text-emerald-200',
  warning: 'bg-amber-500/10 text-amber-700 shadow-e2 dark:text-amber-200',
  info: 'bg-cyan-500/10 text-cyan-700 shadow-e2 dark:text-cyan-200',
  muted: 'bg-muted/30 text-muted-foreground shadow-e2',
  danger: 'bg-destructive/14 text-destructive shadow-e2',
};

export const hospitalStatusPillClass = Object.fromEntries(
  ['available', 'full', 'busy'].map(status => [status, hospitalStatusIdentity(status).pill + ' shadow-e2'])
);

export const hospitalStatusLabel = {
  unknown: 'Unknown',
  available: 'Available',
  full: 'Full',
  busy: 'Busy',
};

export const hospitalStatusIcon = {
  available: MapPin,
  full: Bed,
  busy: Ambulance,
};

export const hospitalSignalIcon = {
  error: AlertCircle,
  all: Hospital,
  available: MapPin,
  full: Bed,
  busy: Ambulance,
  verified: BadgeCheck,
};

// Facility-kind labels: keys mirror the hospitals.provider_type CHECK domain
// (ivisit-app constants/providerTypes.js PROVIDER_TYPES).
export const HOSPITAL_PROVIDER_KIND_LABEL = {
  hospital: 'Hospital',
  pharmacy: 'Pharmacy',
  lab: 'Lab',
  radiology: 'Radiology',
  urgent_care: 'Urgent care',
  clinic: 'Clinic',
  mental_health: 'Mental health',
  womens_care: "Women's care",
  pediatrics: 'Pediatrics',
};

// Provenance labels: keys mirror the hospitals.provider_source CHECK domain
// (org_structure.sql) plus the derived places_import key for rows that carry
// a place_id but predate the provider_source backfill.
export const HOSPITAL_PROVIDER_SOURCE_LABEL = {
  google_places: 'Imported \u00b7 Google Places',
  mapbox_places: 'Imported \u00b7 Mapbox Places',
  places_import: 'Imported \u00b7 Places',
  manual_seed: 'Manually seeded',
  verified_provider: 'Verified provider',
  demo_bootstrap: 'Demo bootstrap',
};

export const HOSPITAL_ROW_MARKER_LABEL = {
  demo: 'Demo',
  imported: 'Imported',
};

export const HOSPITAL_ROW_MARKER_CLASS = {
  demo: 'bg-amber-500/10 text-amber-700 dark:text-amber-200',
  kind: 'bg-muted/40 text-muted-foreground',
  imported: 'bg-muted/40 text-muted-foreground',
};

export const HOSPITAL_VERIFICATION_ORDER = ['pending', 'verified'];

export const HOSPITAL_VERIFICATION_FILL = {
  pending: 'bg-amber-500',
  verified: 'bg-emerald-500',
};

export const HOSPITAL_GRID_COLS = 'grid-cols-[minmax(0,2.7fr)_minmax(72px,1fr)_minmax(28px,.35fr)_minmax(35px,.45fr)_minmax(64px,.6fr)_32px]';
export const HOSPITAL_GRID_COLS_SELECT = 'grid-cols-[28px_minmax(0,2.7fr)_minmax(72px,1fr)_minmax(28px,.35fr)_minmax(35px,.45fr)_minmax(64px,.6fr)_32px]';
