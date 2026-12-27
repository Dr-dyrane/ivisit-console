import React from 'react';
import { Ambulance, Bed, Clock3, Hospital, MapPin, Phone, ShieldAlert, Truck } from 'lucide-react';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { GroupPanel, MetricRow, ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { LocationCell } from '../ui/LocationCell';
import { getStandardizedPatient } from '../../utils/patientUtils';
import { statusLabel, formatRequestTime } from '../mobile/mobile-map/mobileMapPresentation';

const visibleContact = value => typeof value === 'string' && value.trim() && !['No contact', 'No phone recorded'].includes(value);
const recordType = { emergency: 'Request', ambulance: 'Ambulance', hospital: 'Hospital' };
const identityFor = { ambulance: [Ambulance, 'primary'], hospital: [Hospital, 'primary'] };

// Compact map overlays are not independent CRUD receivers. Share the selected
// record's read overview; exact record links own full edit workflows.
export function MapRecordIdentity({ marker, children }) {
  const data = marker.data;
  const patient = marker.type === 'emergency' ? getStandardizedPatient(data) : null;
  const [Icon, tone] = identityFor[marker.type] || [MapPin, 'muted'];
  const title = patient?.name || data.name || data.call_sign || 'Map record';
  return <header data-map-record-identity className="flex items-center gap-3">
    {patient ? <Avatar className="h-12 w-12 shrink-0"><AvatarImage src={patient.avatar || undefined}/><AvatarFallback>{patient.initials}</AvatarFallback></Avatar> :
      <span className={`identity-orb flex h-12 w-12 shrink-0 items-center justify-center rounded-pill ${ROW_IDENTITY_TONES[tone]}`}><Icon className="h-5 w-5" aria-hidden="true"/></span>}
    <div className="min-w-0 flex-1">
      <h3 className="text-base font-semibold leading-tight [overflow-wrap:anywhere]">{title}</h3>
      <p className="mt-1 text-xs font-normal text-muted-foreground">{recordType[marker.type] || 'Record'} · {statusLabel(data.status, 'Status not recorded')}</p>
    </div>{children}
  </header>;
}

export function MapRecordOverview({ marker }) {
  const data = marker.data;
  const patient = marker.type === 'emergency' ? getStandardizedPatient(data) : null;
  return <section data-map-record-overview className="space-y-4">
    {marker.type === 'emergency' && <GroupPanel label="Request details" family="metric" frosted={false}>
      {data.priority && <MetricRow label="Priority" value={statusLabel(data.priority)} icon={ShieldAlert} tone={data.priority==='critical'?'danger':data.priority==='high'?'warning':'muted'}/>}
      {data.created_at && <MetricRow label="Requested" value={formatRequestTime(data.created_at)} icon={Clock3}/>}
      {visibleContact(patient?.phone) && <MetricRow label="Phone" value={patient.phone} icon={Phone}/>}
      {(data.patient_location || data.pickup_location) && <MetricRow label="Patient location" value={<LocationCell location={data.patient_location} pickupLocation={data.pickup_location}/>} icon={MapPin} stacked/>}
      {data.responder_location && <MetricRow label="Responder location" value={<LocationCell location={data.responder_location}/>} icon={MapPin} stacked/>}
      {!data.patient_location && !data.pickup_location && !data.responder_location && <MetricRow label="Location" value={data.address || data.hospital_name || "Not recorded"} icon={MapPin}/>}
    </GroupPanel>}
    {marker.type === 'ambulance' && <GroupPanel label="Vehicle" family="metric" frosted={false}>
      <MetricRow label="Type" value={data.type || 'Not recorded'} icon={Ambulance} tone="primary"/>
      <MetricRow label="Vehicle number" value={data.vehicle_number || 'Not recorded'} icon={Truck}/>
    </GroupPanel>}
    {marker.type === 'hospital' && <GroupPanel label="Facility" family="metric" frosted={false}>
      <MetricRow label="Available beds" value={data.available_beds ?? 'Not recorded'} icon={Bed} tone="primary"/>
      <MetricRow label="Fleet" value={data.ambulances_count ?? 'Not recorded'} icon={Ambulance}/>
      {data.address && <MetricRow label="Address" value={data.address} icon={MapPin} stacked/>}
    </GroupPanel>}
  </section>;
}
