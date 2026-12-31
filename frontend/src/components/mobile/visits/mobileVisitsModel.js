import { resolveVital } from '../../../constants/vitalTracks';
import {getVisitStateIdentity} from '../../pages/visits/visitPageModel';
import { visitOccursToday } from '../../../services/visits/pageProjection';
import { formatRequestDayTime } from '../../../utils/requestDisplay';
import { formatVisitInFacilityTimezone } from '../../../services/visits/normalization';
import { getVisitStatusKey } from '../../../utils/visitRowProjection';
import { groupByRecency } from '../../../utils/groupByRecency';

export const countNumber = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const visitStateAccent = (statusKey) => (
  resolveVital('visit', statusKey)?.accent || 'hsl(var(--muted-foreground))'
);

export const mobileVisitStates = [
  { id: 'all', label: 'All', countKey: 'total', color: 'hsl(var(--muted-foreground))' },
  { id: 'today', label: 'Today', countKey: 'today', color: 'hsl(var(--muted-foreground))' },
  { id: 'scheduled', label: 'Scheduled', countKey: 'scheduled', color: visitStateAccent('scheduled') },
  { id: 'in_progress', label: 'Active', countKey: 'inProgress', color: visitStateAccent('in_progress') },
  { id: 'completed', label: 'Done', countKey: 'completed', color: visitStateAccent('completed') },
  { id: 'cancelled', label: 'Cancelled', countKey: 'cancelled', color: visitStateAccent('cancelled') },
].map(item=>({...item,icon:getVisitStateIdentity(item.id).icon}));

export const getMobileVisitStateCount = ({ item, statistics, visits }) => {
  const fallback = item.id === 'all'
    ? visits.length
    : item.id === 'today' ? visits.filter(visit => visit.sourceKind === 'scheduled_visit' ? String(visit.scheduled_start_at || '').startsWith(new Date().toISOString().slice(0,10)) : visitOccursToday(visit)).length
    : visits.filter((visit) => getVisitStatusKey(visit?.status) === item.id).length;

  return countNumber(statistics?.[item.countKey], fallback);
};

export const hasMobileVisitFilters = (filters = {}) => Boolean(
  filters?.search
  || Boolean(filters?.record_source?.length)
  || (filters?.status && filters.status.length > 0)
  || (filters?.visit_type && filters.visit_type.length > 0)
  || (filters?.care_mode && filters.care_mode.length > 0)
  || filters?.date
);

export const visitWhen = (visit) => (
  (visit?.sourceKind === 'scheduled_visit' && getVisitStatusKey(visit?.status) === 'scheduled' && visit?.scheduled_start_at) ||
  visit?.lifecycle_updated_at || visit?.updated_at || visit?.scheduled_start_at || visit?.date || visit?.scheduled_at || visit?.created_at
);

// Both mobile and tablet use precisely the same optional scan fields.
export const getCompactVisitFields = (visit,row) => {
  const scheduled=visit?.sourceKind==='scheduled_visit';
  const stamp=scheduled?formatVisitInFacilityTimezone(visit):formatRequestDayTime(visitWhen(visit));
  const assignedDriver=row.careTeam.kind==='responder'&&row.careTeam.name&&row.careTeam.name!=='Unassigned'?'Driver: '+row.careTeam.name:null;
  const mode=scheduled&&visit.careModeLabel?visit.careModeLabel:null;
  // An avatar can hide the service glyph. Preserve meaningful recorded care
  // identity when the patient and activity time alone cannot distinguish visits.
  const serviceLabel=!scheduled && row.serviceType && row.serviceType.toLowerCase()!=='visit' ? row.serviceType : null;
  return {subtitle:mode?stamp:assignedDriver||serviceLabel,trailing:mode||(stamp==='No time'?null:stamp),trailingPrimary:Boolean(mode),stamp,assignedDriver,serviceLabel};
};

// Historical appointments are grouped by recorded activity, while their row
// displays the original appointment slot in the facility timezone. Clarify
// that calendar heading without changing a record's date, status or ordering.
const activityLabels = {
  today: 'Activity today', yesterday: 'Activity yesterday', this_week: 'Activity this week',
  last_week: 'Activity last week', this_month: 'Activity this month',
  last_month: 'Activity last month', older: 'Earlier activity',
};
export const getCompactVisitGroups = (items, {project=item=>item, upcomingFirst=false, now=new Date()}={}) =>
  groupByRecency(items,item=>visitWhen(project(item)),item=>getVisitStatusKey(project(item)?.status),now,{upcomingFirst}).map(group=>{
    const rows=group.items.map(project);
    const hasHistoricalAppointment=rows.some(visit=>visit?.sourceKind==='scheduled_visit' && getVisitStatusKey(visit?.status)!=='scheduled');
    if(!activityLabels[group.key]||!hasHistoricalAppointment)return group;
    const hasScheduledAppointment=rows.some(visit=>visit?.sourceKind==='scheduled_visit' && getVisitStatusKey(visit?.status)==='scheduled');
    return {...group,label:hasScheduledAppointment?`${group.label} · activity and appointments`:activityLabels[group.key]};
  });


export const getCompactVisitHeading = ({viewMode, activeKpi, count, loading, failed}) => {
  const appointment = viewMode === 'scheduled';
  const noun = appointment ? 'appointment' : 'visit';
  const title = appointment ? 'Appointments' : 'Visits';
  const plural = count === 1 ? noun : noun+'s';
  if (loading) return {title,noun,summary:null};
  if (failed) return {title,noun,summary:null};
  const qualifier = {scheduled:'scheduled',in_progress:'active',completed:'completed',cancelled:appointment?'cancelled or missed':'cancelled'}[activeKpi];
  const summary = activeKpi === 'today' ? `${count} ${plural} today` : `${count} ${qualifier ? qualifier+' ' : ''}${plural}`;
  return {title,noun,summary};
};
