import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import {createMapRecordState} from '../../app/mapRecordReturn';
import { ChevronRight } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { canReachRoute } from '../../config/mobileRouteActions';

const destinations = {
  emergency: { path: '/emergencies', label: 'Open request' },
  ambulance: { path: '/ambulances', label: 'Open ambulance' },
  hospital: { path: '/hospitals', label: 'Open hospital' },
};

export const getMapRecordDestination = (marker, profile, can) => {
  const target = destinations[marker?.type];
  // Use actual record identity, never a display ID or a guessed destination.
  const id = marker?.data?.id;
  if (!target || !id || !canReachRoute(profile, target.path, can)) return null;
  return { label: target.label, path: target.path + '?id=' + encodeURIComponent(id) };
};

export function MapRecordLink({ marker }) {
  const { profile, can } = useAuth();
  const location=useLocation();
  const destination = getMapRecordDestination(marker, profile, can);
  if (!destination) return null;
  return (
    <Link data-map-record-link to={destination.path} state={createMapRecordState(location,destination.path,window.history.state?.idx)} className="flex min-h-12 w-full items-center justify-between gap-3 rounded-button bg-foreground/[0.06] px-4 py-3 text-sm font-semibold text-foreground transition-colors hover:bg-foreground/[0.1] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
      {destination.label}<ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}
