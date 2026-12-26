import {
  ACTIVE_FLEET_STATUSES,
  getAmbulanceStatusLabel,
  getFleetStatus,
} from '../../../constants/ambulanceStatus';
import { resolveAdaptiveGroups } from '../../../utils/adaptiveGrouping';
import { formatRelativeTime } from '../../../utils/activityUtils';
import { formatDayTime } from '../../../utils/dayTime';

export const metricValue = (value, fallback = 0) => {
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : fallback;
};

export const hasMobileFleetFilters = (filters = {}) => Boolean(
  filters?.search
  || Boolean(filters?.type?.length)
  || Boolean(filters?.status?.length)
  || filters?.hospital
  || filters?.station
  || filters?.created_at?.start
  || filters?.created_at?.end
);

export const getMobileAmbulanceStation = (ambulance) => (
  ambulance?.station_name || ambulance?.hospital || null
);

export const getMobileFleetGrouping = rows => resolveAdaptiveGroups(rows,[
  {key:'station',assign:getMobileAmbulanceStation,orphanLabel:'Unassigned'},
  {type:'coarse-recency',key:'freshness',getDate:unit=>unit.updated_at||unit.created_at},
]);
export const fleetRowStationMeta = (unit,showStation=false) => showStation?getMobileAmbulanceStation(unit):null;

export const getMobileAmbulanceStatus = (ambulance) => (
  getFleetStatus(ambulance)
);

export const getMobileFleetTotals = (statistics, ambulances) => {
  const rows = Array.isArray(ambulances) ? ambulances : [];
  return {
    all: metricValue(statistics?.total, rows.length),
    available: metricValue(
      statistics?.available,
      rows.filter((unit) => getMobileAmbulanceStatus(unit) === 'available').length
    ),
    onRoute: metricValue(
      statistics?.onRoute,
      rows.filter((unit) => ['on_route', 'en_route'].includes(getMobileAmbulanceStatus(unit))).length
    ),
    busy: metricValue(
      statistics?.busy,
      rows.filter((unit) => ACTIVE_FLEET_STATUSES.has(getMobileAmbulanceStatus(unit))).length
    ),
    returning: metricValue(statistics?.returning,rows.filter(unit=>getMobileAmbulanceStatus(unit)==='returning').length),
    offline: metricValue(statistics?.offline,rows.filter(unit=>getMobileAmbulanceStatus(unit)==='offline').length),
    pendingApproval: metricValue(statistics?.pendingApproval,rows.filter(unit=>getMobileAmbulanceStatus(unit)==='pending_approval').length),
    maintenance: metricValue(
      statistics?.maintenance,
      rows.filter((unit) => getMobileAmbulanceStatus(unit) === 'maintenance').length
    ),
  };
};

export const getMobileFleetKpis = totals => [
 {id:'all', label:'Fleet',value:totals.all,color:'hsl(var(--muted-foreground))'},
 {id:'available',label:'Available',value:totals.available,color:'hsl(160 84% 39%)'},
 {id:'on_route',label: 'En route',value:totals.onRoute,color:'hsl(38 92% 50%)'},
 {id:'busy',label:'Active',value:totals.busy,color:'hsl(189 94% 43%)'},
 {id:'maintenance',label:'Service',value:totals.maintenance,color:'hsl(38 92% 50%)'},
 {id:'returning',label:'Returning',value:totals.returning,color:'hsl(var(--muted-foreground))'},
 {id:'offline',label:'Offline',value:totals.offline,color:'hsl(var(--muted-foreground))'},
 {id:'pending_approval',label:'Pending',value:totals.pendingApproval,color:'hsl(var(--muted-foreground))'},
];

export const buildMobileFleetFilterSignature = (filters, kpiFilter) => JSON.stringify({
  search: filters?.search || '',
  type: filters?.type || null,
  station: filters?.hospital || filters?.station || null,
  status: filters?.status?.length ? filters.status : null,
  date: filters?.created_at || null,
  kpi: kpiFilter || 'all',
});

export const getMobileFleetScopeCount = (totals, kpiFilter, exactCount) => {
  // The page projection applies BOTH the sheet filters and selected KPI.
  // Broad facet counts intentionally omit sheet status and cannot be the heading.
  if (Number.isSafeInteger(exactCount) && exactCount >= 0) return exactCount;
  const kpiToTotal = {
    all: 'all',
    available: 'available',
    on_route: 'onRoute',
    busy: 'busy', maintenance:'maintenance', returning:'returning', offline:'offline', pending_approval:'pendingApproval',
  };
  return totals[kpiToTotal[kpiFilter] || 'all'] ?? totals.all;
};

export const getMobileAmbulanceStatusColor = (status) => {
  if (status === 'available') return 'hsl(160 84% 39%)';
  if (status === 'on_route' || status === 'en_route') return 'hsl(38 92% 50%)';
  if (ACTIVE_FLEET_STATUSES.has(status)) return 'hsl(189 94% 43%)';
  return 'hsl(var(--muted-foreground))';
};

export const getMobileAmbulanceOrbClass = (status) => {
  if (status === 'available') {
    return 'bg-emerald-500/12 text-emerald-600 dark:text-emerald-300';
  }
  if (status === 'on_route' || status === 'en_route') {
    return 'bg-amber-500/12 text-amber-700 dark:text-amber-300';
  }
  if (ACTIVE_FLEET_STATUSES.has(status)) {
    return 'bg-cyan-500/12 text-cyan-700 dark:text-cyan-300';
  }
  return 'bg-muted/40 text-muted-foreground';
};

export const getMobileAmbulanceAvailabilityLabel = (status) => {
  return getAmbulanceStatusLabel(status);
};

const formatMobileLabel = (value, fallback = 'Unknown') => {
  const label = String(value || fallback).replace(/_/g, ' ').trim();
  return label ? label.charAt(0).toUpperCase() + label.slice(1) : fallback;
};

export const formatMobileAmbulanceType = (value) => {
  const label = String(value || 'Standard').replace(/_/g, ' ').trim();
  return label ? label.charAt(0).toUpperCase() + label.slice(1) : 'Standard';
};

export const formatMobileAmbulanceEta = (value) => {
  if (!value) return 'Unknown';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? String(value) : formatDayTime(value);
};

export const getMobileAmbulanceRowModel = (ambulance) => {
  const status = getMobileAmbulanceStatus(ambulance);
  const typeLabel = formatMobileAmbulanceType(ambulance.type);
  const activeRun = ACTIVE_FLEET_STATUSES.has(status) || status === 'on_route';
  const vehicle = ambulance.vehicle_label
    || ambulance.license_plate
    || ambulance.vehicle_number
    || 'No vehicle ID';

  return {
    status,
    title: ambulance.call_sign || 'Unknown Unit',
    meta: `${typeLabel} \u00b7 ${vehicle}`,
    time: activeRun
      ? (ambulance.eta ? formatMobileAmbulanceEta(ambulance.eta) : 'En route')
      : formatRelativeTime(ambulance.updated_at),
    availabilityLabel: getMobileAmbulanceAvailabilityLabel(status),
    orbClass: getMobileAmbulanceOrbClass(status),
  };
};

export const getMobileAmbulanceDetailModel = (ambulance) => {
  if (!ambulance) return null;

  const status = getMobileAmbulanceStatus(ambulance);
  const typeLabel = formatMobileAmbulanceType(ambulance.type);
  const activeRun = ACTIVE_FLEET_STATUSES.has(status) || status === 'on_route';

  return {
    status,
    color: getMobileAmbulanceStatusColor(status),
    station: getMobileAmbulanceStation(ambulance) || 'No station',
    typeLabel,
    activeRun,
    unitId: ambulance.display_id
      || `#${String(ambulance.id || '').slice(0, 12).toUpperCase()}`,
    vehicleLabel: ambulance.vehicle_label
      || ambulance.license_plate
      || ambulance.vehicle_number
      || null,
    availabilityLabel: getMobileAmbulanceAvailabilityLabel(status),
    etaLabel: ambulance.eta ? formatMobileAmbulanceEta(ambulance.eta) : 'Unknown',
    currentCallLabel: ambulance.current_call
      ? [
          ambulance.active_call_display_id || 'Linked request',
          ambulance.active_call_status
            ? formatMobileLabel(ambulance.active_call_status)
            : null,
        ].filter(Boolean).join(' \u00b7 ')
      : null,
  };
};
