import { hospitalStatusIdentity } from '../../../constants/hospitalStatusIdentity';
import { formatRelativeTime } from '../../../utils/activityUtils';
import { reportedCount } from './hospitalMobileStatsModel';

export const facilityTypeLabel = (hospital) => {
  const raw = hospital?.type || hospital?.provider_type;
  if (!raw) return 'Facility';
  const text = String(raw).replace(/[_-]+/g, ' ').trim();
  return text ? text.charAt(0).toUpperCase() + text.slice(1) : 'Facility';
};

export const mapsHref = (hospital) => {
  const lat = Number(hospital?.latitude);
  const lng = Number(hospital?.longitude);
  if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
    return `https://maps.google.com/?q=${lat},${lng}`;
  }
  if (hospital?.address) {
    return `https://maps.google.com/?q=${encodeURIComponent(hospital.address)}`;
  }
  return undefined;
};

export const hasMobileHospitalFilters = (filters = {}) => Boolean(
  filters?.search ||
  filters?.verified ||
  filters?.status ||
  filters?.created_at?.start ||
  filters?.created_at?.end
);

export const hasCapacitySignal = (hospital) => (
  (Number(hospital?.available_beds) || 0) > 0 ||
  (Number(hospital?.total_beds) || 0) > 0 ||
  (Number(hospital?.ambulances_count) || 0) > 0
);

export const getHospitalStatus = (hospital) => {
  const status = String(hospital?.status ?? '').trim().toLowerCase();
  // A zero inventory cannot establish that all configured beds are occupied.
  if (status === 'full' && toReportedNonNegativeNumber(hospital.total_beds) === 0 &&
      toReportedNonNegativeNumber(hospital.available_beds) === 0) return 'unknown';
  return ['available', 'busy', 'full'].includes(status) ? status : 'unknown';
};

export const metricValue = (value, fallback = 0) => {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : fallback;
};

export const getMobileHospitalTotals = (statistics) => {
  if (!statistics?.exactCounts) {
    return { total: null, available: null, full: null, busy: null };
  }
  return {
    total: reportedCount(statistics.total),
    available: reportedCount(statistics.available),
    full: reportedCount(statistics.full),
    busy: reportedCount(statistics.busy),
  };
};

export const getMobileHospitalKpis = (totals) => [
  {
    id: 'all',
    label: 'All',
    value: totals.total,
    color: 'hsl(var(--muted-foreground))',
  },
  {
    id: 'available',
    label: 'Available',
    value: totals.available,
    color: hospitalStatusIdentity('available').accent,
  },
  {
    id: 'busy',
    label: 'Busy',
    value: totals.busy,
    color: hospitalStatusIdentity('busy').accent,
  },
  {
    id: 'full',
    label: 'Marked full',
    value: totals.full,
    color: hospitalStatusIdentity('full').accent,
  },
];

// The compact query returns a complete, authoritative prefix. Keep only
// identities in that response; never merge historical pages into a second store.
export const uniqueHospitalRows = (sourceHospitals) => {
  const byId = new Map();
  for (const row of Array.isArray(sourceHospitals) ? sourceHospitals : []) {
    if (row?.id != null) byId.set(row.id, row);
  }
  return [...byId.values()];
};

export const getActiveHospitalStatusFilter = (filters = {}) => (
  Array.isArray(filters?.status)
    ? (filters.status.length === 1 ? filters.status[0] : 'all')
    : (filters?.status || 'all')
);

export const getHospitalScopeCount = (totals, activeStatusFilter) => (
  activeStatusFilter === 'all'
    ? totals.total
    : (totals[activeStatusFilter] ?? totals.total)
);

export const statusColorFor = (status) => hospitalStatusIdentity(status).accent;

export const orbClassFor = (status) => hospitalStatusIdentity(status).orb;

const toReportedNonNegativeNumber = (value) => {
  if (value === null || value === undefined || value === '') return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
};

export const getMobileHospitalRowModel = (hospital) => {
  const status = getHospitalStatus(hospital);
  const beds = toReportedNonNegativeNumber(hospital?.available_beds);
  const totalBeds = toReportedNonNegativeNumber(hospital?.total_beds);
  const fleet = toReportedNonNegativeNumber(hospital?.ambulances_count);
  const capacityText = totalBeds === 0 && beds === 0 ? "No beds configured" : totalBeds > 0
    ? `${beds ?? 'Unknown'} of ${totalBeds} beds`
    : beds !== null
      ? `${beds} beds`
      : fleet !== null
        ? `${fleet} unit${fleet === 1 ? '' : 's'}`
        : null;
  const address = hospital?.address || 'No address provided';

  return {
    status,
    orbClass: orbClassFor(status),
    title: hospital?.name || 'Unnamed Hospital',
    meta: address,
    capacityText,
    availableBeds: totalBeds === 0 && beds === 0 ? null : beds,
    city: hospital?.city || hospital?.state || null,
    freshness: hospital?.last_availability_update && Number.isFinite(Date.parse(hospital.last_availability_update)) ? formatRelativeTime(hospital.last_availability_update) : null,
    verified: hospital?.verified === true,
  };
};

export const getMobileHospitalDetailModel = (hospital) => {
  const status = getHospitalStatus(hospital);
  const fleet = toReportedNonNegativeNumber(hospital?.ambulances_count);
  const beds = toReportedNonNegativeNumber(hospital?.available_beds);
  const totalBeds = toReportedNonNegativeNumber(hospital?.total_beds);
  const rating = Number(hospital?.rating) || 0;
  const icuBeds = hospital?.icu_beds_available != null
    ? Number(hospital.icu_beds_available)
    : null;
  const waitMinutes = Number(hospital?.emergency_wait_time_minutes);
  const specialties = Array.isArray(hospital?.specialties)
    ? hospital.specialties.filter(Boolean)
    : [];

  return {
    status,
    statusColor: statusColorFor(status),
    fleet,
    beds,
    totalBeds,
    rating,
    phone: hospital?.phone,
    facilityId: hospital?.display_id || `#${String(hospital?.id || '').slice(0, 12).toUpperCase()}`,
    icuBeds,
    waitValue: Number.isFinite(waitMinutes) && waitMinutes > 0
      ? `\u2248 ${waitMinutes} min`
      : (hospital?.wait_time || null),
    eligibility: [
      hospital?.emergency_eligible && 'Emergency',
      hospital?.dispatch_eligible && 'Dispatch',
      hospital?.booking_eligible && 'Booking',
    ].filter(Boolean).join(' \u00b7 '),
    availabilityUpdated: hospital?.last_availability_update
      ? formatRelativeTime(hospital.last_availability_update)
      : null,
    specialties,
  };
};
