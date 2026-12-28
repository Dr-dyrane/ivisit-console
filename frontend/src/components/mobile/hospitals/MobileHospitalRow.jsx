import React from 'react';
import { Check, Clock3, Minus, CircleHelp } from 'lucide-react';
import { HospitalSpatialGlyph } from '../../pages/hospitals/HospitalSpatialGlyph';
import { MobileListRow } from '../canon';
import { HospitalVerificationBadge } from './HospitalVerificationBadge';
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
  const retired = Boolean(hospital.retired_at);
  const statusLabel = retired ? 'Retired' : statusPill(model.status).label;

  return (
    <MobileListRow
      item={hospital}
      dataAttr="data-mobile-hospital-row"
      onOpen={onOpen}
      disabled={disabled}
      roomy
      titleClassName="!text-sm"
      ariaLabel={ariaLabel || [model.title, model.verified ? 'Verified facility' : 'Not verified', statusLabel, showCity?model.city:null, !retired&&model.availableBeds!==null?model.availableBeds+' beds available':null].filter(Boolean).join(', ')}
      orbClass={model.orbClass}
      icon={HospitalSpatialGlyph}
      iconSize={38}
      spatialIdentity
      title={model.title}
      titleAdornment={<HospitalVerificationBadge verified={model.verified} decorative />}
      fadeOverflow
      meta={showAddress?model.meta:showCity?model.city:null}
      trailing={<RowTrailingValue primary={!retired && trailingValue===undefined && model.availableBeds!==null} label={retired?"Retired":trailingValue!==undefined?undefined:model.availableBeds!==null?model.availableBeds+' beds available':undefined}>{retired?'Retired':trailingValue!==undefined?trailingValue:model.availableBeds}</RowTrailingValue>}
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
