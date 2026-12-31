import React from 'react';
import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import { CalendarClock, Siren, Stethoscope } from 'lucide-react';
import { getVisitStateIdentity,visitStatusPillClass } from '../../pages/visits/visitPageModel';
import { getPatientInitials } from '../../../utils/patientUtils';
import { visitRowProjection } from '../../../utils/visitRowProjection';
import { MobileListRow, RowTrailingValue } from '../canon/GroupedList';
import { getCompactVisitFields } from './mobileVisitsModel';

const VisitRecordGlyph = ({size}) => <SpatialRecordGlyph kind="visit" icon={CalendarClock} size={size}/>;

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
  const {subtitle,trailing,trailingPrimary,stamp,assignedDriver,serviceLabel}=getCompactVisitFields(visit,row);
  const Marker = identity.icon;
  const hasPatientIdentity = Boolean(row.patientAvatar || (row.patientName && !['Unknown Patient','No patient','Linked patient'].includes(row.patientName)));
  const TypeIcon = isEmergency ? Siren : scheduled ? CalendarClock : Stethoscope;

  return (
    <MobileListRow
      item={visit}
      dataAttr="data-mobile-visit-row"
      onOpen={() => onOpen(visit)}
      ariaLabel={['Open '+row.patientName,row.statusLabel,assignedDriver||serviceLabel,stamp,scheduled?visit.careModeLabel:null].filter(Boolean).join(', ')}
      orbClass={orbClass}
      icon={hasPatientIdentity ? TypeIcon : VisitRecordGlyph}
      spatialIdentity={!hasPatientIdentity} iconSize={hasPatientIdentity ? 20 : 38}
      avatarUrl={row.patientAvatar}
      avatarInitials={hasPatientIdentity ? getPatientInitials(row.patientName) : undefined}
      title={row.patientName}
      meta={subtitle}
      fadeOverflow
      compactTrailing
      showStatusRail={false}
      orbMarker={{status:row.statusKey,label:row.statusLabel,icon:<Marker size={11}/>,className:orbClass}}
      trailing={<RowTrailingValue primary={trailingPrimary}>{trailing}</RowTrailingValue>}
      metaTitle={subtitle}

      selectable={selectable}
      selected={selected}
      selectionMode={selectionMode}
      onToggleSelect={onToggleSelect}
      onLongPress={onLongPress}
    />
  );
};
