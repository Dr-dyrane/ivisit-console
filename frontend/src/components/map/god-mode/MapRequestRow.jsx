import React from 'react';
import { Ambulance, Bed, ClipboardCheck } from 'lucide-react';
import { PROVIDER_MAP_TONES } from '../MarkerIcons/providerMarker';
import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import { getStandardizedPatient } from '../../../utils/patientUtils';
import { statusLabel } from '../../mobile/mobile-map/mobileMapPresentation';

export function MapRequestRow({ request, selected, onOpen, statusImplied = false }) {
  const title = getStandardizedPatient(request).name || 'Request';
  const [Icon, service, tone] = request.service_type === 'bed' ? [Bed, 'Bed request', 'bed'] :
    request.service_type === 'ambulance' ? [Ambulance, 'Ambulance ride', 'ambulance'] : [ClipboardCheck, 'Request'];
  const reference = request.display_id || service;
  return <button type="button" data-map-request-row={request.id} aria-current={selected ? 'true' : undefined}
    onClick={onOpen} className="map-request-clc flex min-h-12 min-w-0 flex-1 items-center gap-2.5 rounded-card px-2 py-1.5 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px]">
    <span className="map-sheet-service-glyph inline-flex shrink-0" style={tone ? {'--marker-tone': PROVIDER_MAP_TONES[tone]} : undefined}>
      <SpatialRecordGlyph kind="request" icon={Icon} size={34} />
    </span>
    <span className="min-w-0 flex-1">
      <span className="block break-words text-sm font-semibold leading-tight">{title}</span>
      <span className="block break-words text-xs tabular-nums text-muted-foreground">{reference}</span>
    </span>
    <span className={statusImplied ? 'sr-only' : 'max-w-[34%] shrink-0 break-words text-right text-xs font-medium text-foreground/80'}>{statusLabel(request.status, 'Status not recorded')}</span>
  </button>;
}
