import React from 'react';
import { Ambulance, ArrowDown, ArrowRight, Navigation } from 'lucide-react';
import { SpatialDestinationGlyph } from '../../console/SpatialDestinationGlyph';
import { Button } from '../../ui/button';
import { FadingText } from '../../ui/FadingText';
import { MapTripStatus } from '../MapTripStatus';
import './driverMission.css';

export const hasDriverMission = (status) => status === 'accepted' || status === 'arrived';

export function getDriverMissionView({ status, destination, pickup, tracking }) {
  if (!hasDriverMission(status)) return null;
  const receiving = destination?.kind === 'hospital';
  const place = pickup && !/^[-+]?\d+(?:\.\d+)?\s*,\s*[-+]?\d+(?:\.\d+)?$/.test(pickup) && pickup !== 'GPS Coordinates'
    ? pickup : receiving || !destination?.coordinates ? 'Pickup location unavailable' : 'Pinned pickup';
  const signal = tracking?.status === 'starting' ? 'Starting location'
    : tracking?.status === 'error' ? 'Location unavailable'
    : tracking?.isActive === false ? 'Not sharing'
    : tracking?.telemetryState?.state === 'live' && tracking?.isActive ? 'Live location'
    : tracking?.telemetryState?.state === 'delayed' ? 'Signal delayed'
    : 'No live signal';
  const facility = destination?.label || 'Not assigned';
  return {
    receiving, pickup: place, facility, signal,
    stage: receiving ? 'To receiving facility' : 'To pickup',
    title: receiving ? (facility === 'Not assigned' ? 'Receiving facility not assigned' : facility) : place,
    secondary: receiving ? destination?.hospital?.address : null,
    companion: receiving ? place : facility,
    companionLabel: receiving ? 'Pickup' : 'Next',
    navigateLabel: receiving ? 'Navigate to hospital' : 'Navigate to pickup',
  };
}

function DriverVehicle({ size = 34 }) {
  return <span className="driver-mission-vehicle" aria-hidden="true"><SpatialDestinationGlyph path="/ambulances" size={size} fallback={Ambulance} /></span>;
}

export function DriverMissionSummary({ view, onExpand }) {
  return <button type="button" onClick={onExpand} className="driver-mission-summary" aria-label={'Show trip details: ' + view.stage + ', ' + view.title}>
    <DriverVehicle size={29} />
    <span className="min-w-0"><span className="driver-mission-stage">{view.stage}</span><FadingText title={view.title}>{view.title}</FadingText></span>
    <span className="driver-mission-signal">{view.signal}</span>
  </button>;
}

export function DriverMission({
  view, assignmentStatus, statusLabel, requestLabel, unitLabel, detent, onExpand,
  primaryAction, actionNote, onNavigate, navigationAvailable, locationControl,
}) {
  const expanded = detent === 'expanded';
  return <article className="driver-mission" data-driver-mission data-driver-leg={view.receiving ? 'facility' : 'pickup'}>
    <div className="driver-mission-head">
      <DriverVehicle />
      <span className="driver-mission-stage">{view.stage}</span>
      <span className="driver-mission-signal" data-live={view.signal === 'Live location' || undefined}>{view.signal}</span>
    </div>
    <h2 className="driver-mission-address">{view.title}</h2>
    {view.secondary && <p className="driver-mission-subtitle">{view.secondary}</p>}
    <p className="driver-mission-companion"><ArrowRight size={15} aria-hidden="true" /><span>{view.companionLabel} · <strong>{view.companion}</strong></span></p>
    {actionNote && <p className="driver-mission-note">{actionNote}</p>}
    <div className="driver-mission-actions">
      {primaryAction}
      <Button type="button" variant="ghost" onClick={onNavigate} disabled={!navigationAvailable} className="driver-mission-directions" aria-label={view.navigateLabel}>
        <Navigation size={20} aria-hidden="true" />
      </Button>
    </div>
    <button type="button" className="driver-mission-details" onClick={onExpand} aria-expanded={expanded}>Trip details <ArrowDown size={15} aria-hidden="true" className={expanded ? 'rotate-180' : undefined} /></button>
    {expanded && <div className="driver-mission-facts" aria-label="Trip details" data-driver-mission-details>
      <div className="driver-mission-record">
        <span>{requestLabel ? '#' + requestLabel : 'Assignment'}</span>
        <MapTripStatus status={assignmentStatus}>{statusLabel}</MapTripStatus>
        {unitLabel && <span>Unit {unitLabel}</span>}
      </div>
      {locationControl}
    </div>}
  </article>;
}
