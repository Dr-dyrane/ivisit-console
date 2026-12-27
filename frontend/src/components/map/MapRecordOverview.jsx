import React, { useEffect, useState } from 'react';
import { Ambulance, Bed, Clock3, ChevronDown, Hospital, MapPin, Phone, ShieldAlert, Truck } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { GroupPanel, MetricRow } from '../mobile/canon/GroupedList';
import { LocationCell } from '../ui/LocationCell';
import { getStandardizedPatient } from '../../utils/patientUtils';
import {getRequestTracking} from './mapViewModel';
import {PROVIDER_MAP_TONES} from './MarkerIcons/providerMarker';
import { statusLabel, formatRequestTime } from '../mobile/mobile-map/mobileMapPresentation';

const visibleContact = value => typeof value === 'string' && value.trim() && !['No contact', 'No phone recorded'].includes(value);
const recordType = { emergency: 'Request', ambulance: 'Ambulance', hospital: 'Hospital' };
const identityFor = { ambulance: [Ambulance, 'ambulance'], hospital: [Hospital, 'hospital'] };

// Compact map overlays are not independent CRUD receivers. Share the selected
// record's read overview; exact record links own full edit workflows.
export function MapRecordIdentity({ marker, children }) {
  const data = marker.data;
  const patient = marker.type === 'emergency' ? getStandardizedPatient(data) : null;
  const [Icon, tone] = identityFor[marker.type] || [MapPin, 'muted'];
  const title = patient?.name || data.name || data.call_sign || 'Map record';
  return <header data-map-record-identity className="flex items-center gap-3">
    {patient ? <Avatar className="h-12 w-12 shrink-0"><AvatarImage src={patient.avatar || undefined}/><AvatarFallback>{patient.initials}</AvatarFallback></Avatar> :
      <span data-map-identity-tone={tone} className="provider-sheet-identity surface-control flex h-12 w-12 shrink-0 items-center justify-center rounded-pill" style={PROVIDER_MAP_TONES[tone]?{'--marker-tone':PROVIDER_MAP_TONES[tone]}:undefined}><Icon className="h-5 w-5" aria-hidden="true"/></span>}
    <div className="min-w-0 flex-1">
      <h3 className="text-base font-semibold leading-tight [overflow-wrap:anywhere]">{title}</h3>
      <p className="mt-1 text-xs font-normal text-muted-foreground">{recordType[marker.type] || 'Record'} · {statusLabel(data.status, 'Status not recorded')}</p>
    </div>{children}
  </header>;
}

export function MapRecordOverview({ marker, compact = false }) {
  const data = marker.data;
  const patient = marker.type === 'emergency' ? getStandardizedPatient(data) : null;
  const [now,setNow] = useState(Date.now);
  useEffect(() => {
    if (marker.type !== 'emergency' || data.service_type !== 'ambulance') return undefined;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [marker.type,data.service_type]);
  const tracking = getRequestTracking(data,now);
  return <section data-map-record-overview className="space-y-4">
    {marker.type === 'emergency' && <GroupPanel label="Request details" family="metric" frosted={false}>
      {data.service_type === 'ambulance' && (data.ambulance_id || data.responder_id) && <MetricRow label="Tracking" value={tracking.label} icon={MapPin} tone={tracking.state==='live'?'success':tracking.state==='delayed'?'warning':'muted'}/>}
      {(compact || data.priority) && <MetricRow label="Priority" value={statusLabel(data.priority, 'Not recorded')} icon={ShieldAlert} tone={data.priority==='critical'?'danger':data.priority==='high'?'warning':'muted'}/>}
      {!compact && data.created_at && <MetricRow label="Requested" value={formatRequestTime(data.created_at)} icon={Clock3}/>}
      {!compact && visibleContact(patient?.phone) && <MetricRow label="Phone" value={patient.phone} icon={Phone}/>}
      {!compact && (data.patient_location || data.pickup_location) && <MetricRow label="Patient location" value={<LocationCell location={data.patient_location} pickupLocation={data.pickup_location}/>} icon={MapPin} stacked/>}
      {!compact && data.responder_location && <MetricRow label="Responder location" value={<LocationCell location={data.responder_location}/>} icon={MapPin} stacked/>}
      {!compact && !data.patient_location && !data.pickup_location && !data.responder_location && <MetricRow label="Location" value={data.address || data.hospital_name || "Not recorded"} icon={MapPin}/>}
    </GroupPanel>}
    {marker.type === 'ambulance' && <GroupPanel label="Vehicle" family="metric" frosted={false}>
      <MetricRow label="Type" value={data.type || 'Not recorded'} icon={Ambulance} tone="primary"/>
      {!compact && <MetricRow label="Vehicle number" value={data.vehicle_number || 'Not recorded'} icon={Truck}/>}
    </GroupPanel>}
    {marker.type === 'hospital' && <GroupPanel label="Facility" family="metric" frosted={false}>
      <MetricRow label="Available beds" value={data.available_beds ?? 'Not recorded'} icon={Bed} tone="success"/>
      {!compact && <MetricRow label="Fleet" value={data.ambulances_count ?? 'Not recorded'} icon={Ambulance}/>}
      {!compact && data.address && <MetricRow label="Address" value={data.address} icon={MapPin} stacked/>}
    </GroupPanel>}
  </section>;
}

// The decision layer is intentionally short. A disclosure reveals secondary
// recorded fields in the same surface; no hidden next-step action or fake edit.
export function MapRecordDisclosure({ marker }) {
  const [expanded, setExpanded] = useState(false);
  return <div data-map-record-disclosure className="space-y-2">
    <MapRecordOverview marker={marker} compact={!expanded}/>
    <button type="button" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}
      className="flex min-h-11 w-full items-center justify-between rounded-button surface-control px-3 text-sm font-semibold">
      {expanded ? 'Hide details' : 'View details'}<ChevronDown aria-hidden="true" className={`h-4 w-4 text-muted-foreground transition-transform ${expanded ? 'rotate-180' : ''}`} />
    </button>
  </div>;
}
