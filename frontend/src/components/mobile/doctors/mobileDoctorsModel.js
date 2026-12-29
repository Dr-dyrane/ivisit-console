import { Users } from 'lucide-react';
import { getStaffStatusMeta } from '../../pages/doctors/staffPageModel';
import { resolveAdaptiveGroups } from '../../../utils/adaptiveGrouping';

const ALPHA_ORDER = ['A-F', 'G-L', 'M-R', 'S-Z', '#'];

export const metricValue = (value, fallback = 0) => {
  if(value === null) return null;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? numericValue : fallback;
};

export const getStatus = (doctor) => {
  const status = String(doctor?.status || 'unknown').toLowerCase();
  return status === 'available' && doctor?.is_available === false ? 'unavailable' : status;
};

export const getDoctorStatusPill = (doctor) => {
  const meta=getStaffStatusMeta(getStatus(doctor));
  return {label:meta.label,className:meta.tone};
};

export const getFacility = (doctor) => doctor?.hospitals?.name || null;

export const coarseAlpha = (name) => {
  const stripped = String(name || '')
    .replace(/^\s*(dr|prof|mr|mrs|ms)\.?\s+/i, '')
    .trim()
    .toUpperCase();
  const code = stripped.charCodeAt(0);
  if (!(code >= 65 && code <= 90)) return '#';
  if (code <= 70) return 'A-F';
  if (code <= 76) return 'G-L';
  if (code <= 82) return 'M-R';
  return 'S-Z';
};

export const orbClassFor = (status) => getStaffStatusMeta(status).tone;

export const hasActiveDoctorFilters = (filters = {}) => Boolean(
  filters?.search
  || (filters?.kpiFilter && filters.kpiFilter !== 'all')
  || filters?.status?.length
  || filters?.specialization?.length
  || filters?.created_at?.start
  || filters?.created_at?.end
);

export const buildMobileDoctorTotals = ({ statistics, sourceDoctors }) => ({
  all: metricValue(statistics?.total, sourceDoctors.length),
  available: metricValue(
    statistics?.available,
    sourceDoctors.filter((doctor) => getStatus(doctor) === 'available').length
  ),
  onCall: metricValue(
    statistics?.onCall,
    sourceDoctors.filter((doctor) => getStatus(doctor) === 'on_call').length
  ),
  offDuty: metricValue(statistics?.off_duty, sourceDoctors.filter((doctor) => getStatus(doctor) === 'off_duty').length),
  busy: metricValue(
    statistics?.busy,
    sourceDoctors.filter((doctor) => getStatus(doctor) === 'busy').length
  ),
});

export const buildMobileDoctorKpis = (totals) => [
  { id:'all', label:'Doctors', value:totals.all, color:'hsl(var(--muted-foreground))', icon:Users },
  ...[['available','available'],['on_call','onCall'],['busy','busy'],['off_duty','offDuty']].map(([id,key])=>{
    const meta=getStaffStatusMeta(id);
    return {id,label:meta.label,value:totals[key],color:meta.color,icon:meta.icon};
  }),
];

export const getMobileDoctorScopeCount = ({ totals, activeKpi }) => {
  const kpiToTotal = { all: 'all', available: 'available', on_call: 'onCall', busy: 'busy', off_duty: 'offDuty' };
  return totals[kpiToTotal[activeKpi] || 'all'] ?? totals.all;
};

export const getMobileDoctorGroups = (doctors) => resolveAdaptiveGroups(doctors, [
  { key: 'facility', assign: getFacility, orphanLabel: 'Unassigned' },
  {
    key: 'alpha',
    assign: (doctor) => coarseAlpha(doctor.name),
    order: (keys) => keys.slice().sort((a, b) => ALPHA_ORDER.indexOf(a) - ALPHA_ORDER.indexOf(b)),
  },
  { type: 'coarse-recency', key: 'joined', getDate: (doctor) => doctor.updated_at || doctor.created_at },
]).groups;

export const getMobileDoctorDetail = (doctor) => ({
  name: doctor?.name || 'Unknown doctor',
  specialty: doctor?.specialization || 'General',
  facility: getFacility(doctor) || 'No facility',
  phone: doctor?.phone || 'No phone',
  status: getStatus(doctor),
});
