import React from 'react';
import { rideTrackingStatusIdentity } from '../../constants/vitalTracks';

export function MapTripStatus({ status, children }) {
  return <span data-map-trip-status={status || 'unknown'} className={'font-semibold ' + rideTrackingStatusIdentity(status).text}>{children}</span>;
}
