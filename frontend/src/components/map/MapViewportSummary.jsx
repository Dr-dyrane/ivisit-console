import React from 'react';
import {CopilotActionButton} from '../../features/copilot';
import {createMapStatisticsRequest} from '../../features/copilot/finalDomainRequests';
import { operatorLocationCopy } from './useOperatorLocation';
import { LocateFixed, MapPin } from 'lucide-react';
import { COMPACT_DISPLAY_HEADLINE } from '../console/SignalPanel';
import { MAP_SHEET_MATERIAL } from '../mobile/canon/constants';
import './AppMapSheet.css';

const getLensLabel = (locationStatus, focusSource, radiusKm) => {
  if (locationStatus === 'locating') return 'Finding your area';
  if (focusSource === 'user') return `Within ${radiusKm} km`;
  if (focusSource === 'default') return `Default area - ${radiusKm} km`;
  return `Operational area - ${radiusKm} km`;
};

export const MapViewportSummary = ({
  lens,
  locationStatus,
  focusSource,
  compact = false,
  routeCount = 0,
  demo = false,
  privateLocationView = false,
}) => {
  const label = demo ? `Demo area · ${lens.radiusKm} km` : getLensLabel(locationStatus, focusSource, lens.radiusKm);
  const locationLabel = privateLocationView ? 'Your location · private on this device'
    : demo || ['denied', 'timeout', 'unavailable'].includes(locationStatus) ? operatorLocationCopy[locationStatus] : null;
  const LocationIcon = focusSource === 'user' ? LocateFixed : MapPin;

  if (compact) {
    return (
      <div className="grid min-h-9 grid-cols-[minmax(0,1fr)_auto_auto] items-center gap-x-2 gap-y-1 px-2 pt-2 text-[11px] font-medium text-muted-foreground" aria-label="Map area summary">
        <div className="flex min-w-0 items-center gap-2">
          <LocationIcon className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{label}</span>
        </div>
        <div className="flex shrink-0 items-center gap-2 text-foreground/75">
          <span>{typeof lens.requests === 'number' ? `${lens.requests} requests` : `Requests: ${lens.requests}`}</span>
          <span>{typeof lens.hospitals === 'number' ? `${lens.hospitals} hospitals` : `Hospitals: ${lens.hospitals}`}</span>
        </div>
        <CopilotActionButton iconOnly label="Explain map area" request={createMapStatisticsRequest({lens,routeCount,unavailable:locationStatus==='locating'})}/>
        {locationLabel && <span role="status" className="col-span-3 text-left">{locationLabel}</span>}
        {routeCount > 0 && (
          <span className="col-span-3 text-right text-foreground/75">Route preview</span>
        )}
      </div>
    );
  }

  const metrics = [
    { label: 'Requests', accessibilityLabel: 'Requests shown', value: lens.requests, tone: 'bg-destructive' },
    { label: 'Hospitals', accessibilityLabel: 'Hospitals shown', value: lens.hospitals, tone: 'bg-emerald-500' },
    { label: 'Units', accessibilityLabel: 'Units shown', value: lens.ambulances, tone: 'bg-sky-500' },
  ];

  return (
    <section className={`app-map-island-desktop absolute left-[14px] top-[14px] z-[120] w-[min(382px,46%)] p-5 ${MAP_SHEET_MATERIAL}`} aria-label="Map area summary">
      <div className="mb-1 flex items-center gap-2 text-xs font-medium text-muted-foreground">
        <LocationIcon className="h-3.5 w-3.5" />
        {label}
      </div>
      {locationLabel && <div role="status" className="mb-1 text-xs text-muted-foreground">{locationLabel}</div>}
      <h2 className={`${COMPACT_DISPLAY_HEADLINE} mb-3`}>Operations</h2>
      <div className="grid grid-cols-3 gap-2">
        {metrics.map((metric) => (
          <div key={metric.label} aria-label={metric.accessibilityLabel} className="min-w-0 rounded-inner bg-foreground/[0.045] p-2">
            <div className="flex items-center gap-1.5 text-[11px] leading-tight text-muted-foreground"><span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-pill ${metric.tone}`}/>{metric.label}</div>
            <div className="mt-1 text-sm font-semibold">{metric.value}</div>
          </div>
        ))}
      </div>
      <CopilotActionButton compact label="Explain map area" request={createMapStatisticsRequest({lens,routeCount,unavailable:locationStatus==='locating'})}/>
      {routeCount > 0 && (
        <div className="mt-2 text-[10px] font-medium text-muted-foreground">Selected route preview</div>
      )}
    </section>
  );
};
