import React from 'react';
import { Hospital, BadgeCheck, Check, Clock3, Minus, CircleHelp } from 'lucide-react';
import { MobileListRow } from '../canon';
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
}) => {
  const model = getMobileHospitalRowModel(hospital);
  const StatusIcon = ({available: Check, busy: Clock3, full: Minus})[model.status] || CircleHelp;
  const statusLabel = statusPill(model.status).label;

  return (
    <MobileListRow
      item={hospital}
      dataAttr="data-mobile-hospital-row"
      onOpen={onOpen}
      ariaLabel={[model.title, model.verified ? 'Verified facility' : null, statusLabel, model.meta].filter(Boolean).join(', ')}
      orbClass={model.orbClass}
      icon={Hospital}
      title={<span>{model.title}{model.verified && <BadgeCheck className="ml-1 inline-block h-4 w-4 align-text-bottom text-sky-600 dark:text-sky-300" aria-hidden="true" />}</span>}
      meta={model.meta}
      metaClassName="line-clamp-2"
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
