import React from 'react';
import { Hospital, BadgeCheck, BadgeX, Check, Clock3, Minus, CircleHelp } from 'lucide-react';
import { MobileListRow } from '../canon';
import { RowTrailingValue } from '../canon/GroupedList';
import { statusPill } from '../../../constants/vitalTracks';
import { getMobileHospitalRowModel } from './mobileHospitalsModel';

export const MobileHospitalRow = ({
  hospital,
  onOpen,
  selectionEnabled,
  selected,
  current=false,
  inlineDetail=false,
  selectionMode,
  onSelect,
  showCity=false,
  showAddress=false,
  trailingValue,
  disabled=false,
  ariaLabel,
}) => {
  const model = getMobileHospitalRowModel(hospital);
  const StatusIcon = ({available: Check, busy: Clock3, full: Minus})[model.status] || CircleHelp;
  const statusLabel = statusPill(model.status).label;

  return (
    <MobileListRow
      item={hospital}
      dataAttr="data-mobile-hospital-row"
      onOpen={onOpen}
      disabled={disabled}
      roomy
      titleClassName="!text-sm"
      ariaLabel={ariaLabel || [model.title, model.verified ? 'Verified facility' : 'Not verified', statusLabel, showCity?model.city:null, model.availableBeds!==null?model.availableBeds+' beds available':null].filter(Boolean).join(', ')}
      orbClass={model.orbClass}
      icon={Hospital}
      title={model.title}
      titleAdornment={model.verified ? <BadgeCheck className="h-4 w-4 text-sky-600 dark:text-sky-300" aria-hidden="true" /> : <BadgeX className="h-4 w-4 text-muted-foreground/70" aria-hidden="true" /> }
      fadeOverflow
      meta={showAddress?model.meta:showCity?model.city:null}
      trailing={<RowTrailingValue label={trailingValue!==undefined?undefined:model.availableBeds!==null?model.availableBeds+' beds available':undefined}>{trailingValue!==undefined?trailingValue:model.availableBeds}</RowTrailingValue>}
      orbMarker={{ status: model.status, label: statusLabel, icon: <StatusIcon size={11} strokeWidth={2.7} /> }}
      selectable={selectionEnabled}
      selected={selected}
      current={current}
      inlineDetail={inlineDetail}
      selectionMode={selectionMode}
      onToggleSelect={(item) => onSelect?.(item.id, !selected)}
      onLongPress={(item) => onSelect?.(item.id, true)}
    />
  );
};
