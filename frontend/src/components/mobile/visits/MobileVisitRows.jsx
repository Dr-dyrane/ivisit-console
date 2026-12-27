import React from 'react';
import { CalendarClock, Siren, Stethoscope } from 'lucide-react';
import { getVisitStateIdentity,visitStatusPillClass } from '../../pages/visits/visitPageModel';
import { formatRequestDayTime } from '../../../utils/requestDisplay';
import { getPatientInitials } from '../../../utils/patientUtils';
import { visitRowProjection } from '../../../utils/visitRowProjection';
import { MobileListRow, RowTrailingValue } from '../canon/GroupedList';
import { visitWhen } from './mobileVisitsModel';
import { formatVisitInFacilityTimezone } from '../../../services/visits/normalization';

export const MobileVisitErrorBanner = ({ message, onRetry }) => (
  <div
    className="rounded-inner bg-destructive/10 p-4 text-sm text-destructive shadow-[0_18px_54px_rgba(239,68,68,0.10)]"
    data-testid="mobile-visits-error-state"
  >
    <p className="font-semibold">Visits could not load</p>
    <p className="mt-1 text-xs leading-5 text-destructive/75">{message}</p>
    <button
      type="button"
      onClick={onRetry}
      className="mt-3 h-9 rounded-pill bg-destructive/10 px-4 text-xs font-semibold transition-all hover:bg-destructive/15 active:scale-[0.96]"
    >
      Retry
    </button>
  </div>
);

export const MobileVisitRow = ({
  visit,
  onOpen,
  selectable,
  selected,
  selectionMode,
  onToggleSelect,
  onLongPress,
}) => {
  const row = visitRowProjection(visit);
  const identity=getVisitStateIdentity(row.statusKey);
  const orbClass=visitStatusPillClass[row.statusKey==='no_show'?'cancelled':row.statusKey]||'bg-muted/34 text-muted-foreground';
  const isEmergency = String(visit?.visit_type || visit?.type || '').includes('emergency');
  const scheduled = visit?.sourceKind === 'scheduled_visit';
  const stamp = scheduled ? formatVisitInFacilityTimezone(visit) : formatRequestDayTime(visitWhen(visit));
  const assignedDriver = row.careTeam.kind==='responder' && row.careTeam.name && row.careTeam.name!=='Unassigned' ? 'Driver: '+row.careTeam.name : null;
  const Marker = identity.icon;
  const TypeIcon = isEmergency ? Siren : scheduled ? CalendarClock : Stethoscope;

  return (
    <MobileListRow
      item={visit}
      dataAttr="data-mobile-visit-row"
      onOpen={() => onOpen(visit)}
      ariaLabel={['Open '+row.patientName,row.statusLabel,assignedDriver,stamp,scheduled?visit.careModeLabel:null].filter(Boolean).join(', ')}
      orbClass={orbClass}
      icon={TypeIcon}
      avatarUrl={row.patientAvatar}
      avatarInitials={getPatientInitials(row.patientName)}
      title={row.patientName}
      meta={scheduled && visit.careModeLabel ? stamp : assignedDriver}
      fadeOverflow
      compactTrailing
      showStatusRail={false}
      orbMarker={{status:row.statusKey,label:row.statusLabel,icon:<Marker size={11}/>,className:orbClass}}
      trailing={scheduled && visit.careModeLabel ? <RowTrailingValue primary>{visit.careModeLabel}</RowTrailingValue> : <RowTrailingValue>{stamp}</RowTrailingValue>}
      metaTitle={scheduled ? formatVisitInFacilityTimezone(visit) : formatRequestDayTime(visitWhen(visit))}

      selectable={selectable}
      selected={selected}
      selectionMode={selectionMode}
      onToggleSelect={onToggleSelect}
      onLongPress={onLongPress}
    />
  );
};
