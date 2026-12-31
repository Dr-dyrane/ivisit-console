import {PROVIDER_MAP_TONES} from '../MarkerIcons/providerMarker';
import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Hospital,
  Loader2,
  LocateFixed,
  MapPin,
  Navigation,
  Radio,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../../ui/button';
import { AppMapSheet } from '../AppMapSheet';
import { formatEmergencyLocation } from '../../../utils/locationUtils';
import {
  buildDriverDirectionsUrl,
  formatLocationSharedAt,
  formatOfferExpiry,
  getDriverDestination,
  getDriverNextAction,
  getDriverUnitLabel,
} from './driverAssignmentModel';
import { DriverMission, DriverMissionSummary, getDriverMissionView } from './DriverMission';
import { MapTripStatus } from '../MapTripStatus';
import { statusLabel } from './mapPresentation';

const trackingCopy = (tracking, locationRecorded) => {
  if (tracking.status === 'starting') return 'Starting live location';
  if (tracking.status === 'error') return tracking.error;
  if (tracking.isActive) return formatLocationSharedAt(tracking.lastSharedAt);
  if (tracking.telemetryState?.state === 'delayed') return 'Last signal is delayed';
  if (tracking.telemetryState?.state === 'lost') return 'Live signal is unavailable';
  return locationRecorded ? 'Last location recorded' : 'Keep this map open to share';
};

export function DriverAssignmentCard({
  assignedAmbulance,
  driverAction,
  driverAssignment,
  driverFeedError,
  driverFeedLoading,
  driverLocationRecorded,
  driverTracking,
  onAssignmentAction,
  hospitals,
}) {
  const [completionArmed, setCompletionArmed] = useState(false);
  const [declineArmed, setDeclineArmed] = useState(false);
  const nextAction = getDriverNextAction(driverAssignment?.assignment_status, {
    guarded: true,
    locationActive: driverTracking.isActive,
    locationStatus: driverTracking.status,
    patientAcknowledgementState: driverAssignment?.patient_acknowledgement_state,
    telemetryState: driverTracking.telemetryState?.state,
  });
  const destination = getDriverDestination({ emergency: driverAssignment, hospitals });
  const directionsUrl = buildDriverDirectionsUrl(destination?.coordinates);
  const unitLabel = getDriverUnitLabel({ ambulance: assignedAmbulance, emergency: driverAssignment });
  const offerCopy = formatOfferExpiry(driverAssignment?.offer_expires_at);
  const isOffer = driverAssignment?.assignment_status === 'offered';
  const isExpiredOffer = driverAssignment?.assignment_status === 'expired';
  const primaryPending = Boolean(
    nextAction?.action
    && (
      driverAction === nextAction.action
      || (nextAction.action === 'restore_location' && driverTracking.status === 'starting')
    )
  );

  useEffect(() => {
    setCompletionArmed(false);
    setDeclineArmed(false);
  }, [driverAssignment?.assignment_id, driverAssignment?.assignment_status]);

  const handleNavigate = () => {
    if (!directionsUrl) {
      toast.info('Route coordinates are not available yet');
      return;
    }
    window.open(directionsUrl, '_blank', 'noopener,noreferrer');
  };

  const handlePrimaryAction = () => {
    if (!nextAction) return;
    if (nextAction.action === 'restore_location') {
      driverTracking.start();
      return;
    }
    if (!nextAction.action || nextAction.disabled) return;
    if (nextAction.requiresConfirmation && !completionArmed) {
      setCompletionArmed(true);
      return;
    }
    onAssignmentAction(nextAction.action);
  };

  const handleDecline = () => {
    if (!declineArmed) {
      setDeclineArmed(true);
      return;
    }
    onAssignmentAction('decline', 'Responder declined the offer');
  };

  const trackingControl = assignedAmbulance && (
    <div data-driver-location-control className="mt-2 flex items-center justify-between gap-3 rounded-inner bg-muted/25 px-3 py-2.5">
      <div className="min-w-0">
        <p className="text-xs font-semibold">{driverTracking.isActive ? 'Live location on' : 'Live location'}</p>
        <p className={`truncate text-[11px] ${driverTracking.status === 'error' ? 'text-destructive' : 'text-muted-foreground'}`}>
          {trackingCopy(driverTracking, driverLocationRecorded)}
        </p>
      </div>
      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => (driverTracking.isActive ? driverTracking.stop() : driverTracking.start())}
        className="h-9 rounded-button bg-foreground/[0.07] px-3"
        aria-busy={driverTracking.status === 'starting'}
      >
        {driverTracking.status === 'starting'
          ? <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
          : <LocateFixed className="mr-1.5 h-3.5 w-3.5" />}
        {driverTracking.isActive ? 'Stop' : 'Go live'}
      </Button>
    </div>
  );


  const mission = getDriverMissionView({
    status: driverAssignment?.assignment_status,
    destination,
    pickup: driverAssignment ? formatEmergencyLocation(driverAssignment.patient_location, driverAssignment.pickup_location) : null,
    tracking: driverTracking,
  });
  if (mission) return (
    <AppMapSheet title="Driver assignment" className="network-map-sheet driver-map-sheet rounded-sheet"
      collapsedContent={({setDetent}) => <DriverMissionSummary view={mission} onExpand={() => setDetent('half')} />}>
      {({detent,setDetent}) => <DriverMission
        view={mission}
        assignmentStatus={driverAssignment.assignment_status}
        statusLabel={statusLabel(driverAssignment.assignment_status, 'Assigned')}
        requestLabel={driverAssignment.display_id || driverAssignment.request_id?.slice(-6)}
        unitLabel={unitLabel}
        detent={detent}
        onExpand={() => setDetent(detent === 'expanded' ? 'half' : 'expanded')}
        onNavigate={handleNavigate}
        navigationAvailable={Boolean(directionsUrl)}
        actionNote={nextAction?.supportCopy}
        locationControl={trackingControl}
        primaryAction={nextAction && (
          <Button type="button" variant="ghost" onClick={handlePrimaryAction}
            disabled={driverAction !== null || nextAction.disabled} aria-busy={primaryPending}
            data-driver-mission-action className="rounded-button map-spatial-cta font-semibold">
            {primaryPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : nextAction.action === 'complete' ? <CheckCircle2 className="mr-2 h-4 w-4" /> : <Navigation className="mr-2 h-4 w-4" />}
            {primaryPending ? nextAction.busyLabel : completionArmed ? 'Confirm complete' : nextAction.label}
          </Button>
        )}
      />}
    </AppMapSheet>
  );
  return (
    <AppMapSheet title="Driver assignment" className="network-map-sheet driver-map-sheet rounded-sheet">
      <div className="mb-3 flex items-center justify-between">
        <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-destructive">
          <Radio className="h-3.5 w-3.5" />
          {isOffer ? 'New offer' : isExpiredOffer ? 'Offer closed' : 'Driver status'}
        </div>
        <div className="text-[11px] font-medium text-muted-foreground">{unitLabel || 'Unit unavailable'}</div>
      </div>

      {driverFeedLoading && !driverAssignment ? (
        <div className="space-y-2" aria-label="Loading driver assignments">
          <div className="h-14 animate-pulse rounded-inner bg-muted/35" />
          <div className="h-10 animate-pulse rounded-button bg-muted/30" />
        </div>
      ) : driverFeedError && !driverAssignment ? (
        <div className="rounded-inner bg-amber-500/10 px-4 py-4 text-center">
          <AlertTriangle className="mx-auto h-5 w-5 text-amber-700 dark:text-amber-200" />
          <p className="mt-2 text-sm font-semibold">Assignments unavailable</p>
          <p className="mt-1 text-xs text-muted-foreground">{driverFeedError}</p>
        </div>
      ) : driverAssignment ? (
        <>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="truncate text-base font-semibold">
                {isExpiredOffer ? 'Offer expired' : 'Emergency request'}
              </h2>
              <p className="text-xs text-muted-foreground">
                #{driverAssignment.display_id || driverAssignment.request_id?.slice(-6)} · <MapTripStatus status={driverAssignment.assignment_status}>{statusLabel(driverAssignment.assignment_status, 'Assigned')}</MapTripStatus>
              </p>
              {isOffer && offerCopy && <p className="mt-1 text-[11px] font-medium text-amber-700 dark:text-amber-200">{offerCopy}</p>}
              {isExpiredOffer && <p className="mt-1 text-[11px] text-muted-foreground">This offer has closed. Wait for the next assignment.</p>}
            </div>
            <Button type="button" variant="ghost" onClick={handleNavigate} className="h-9 w-9 rounded-button bg-muted/35 p-0" aria-label="Open driving directions">
              <Navigation className="h-4 w-4" />
            </Button>
          </div>

          <div className="mt-3 space-y-2 rounded-inner bg-muted/28 p-3">
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />
              <div className="min-w-0"><p className="text-[10px] font-semibold text-muted-foreground">Pickup</p><p className="line-clamp-2 text-xs font-medium">{formatEmergencyLocation(driverAssignment.patient_location)}</p></div>
            </div>
            <div className="flex items-start gap-2">
              <Hospital className="mt-0.5 h-4 w-4 shrink-0 provider-sheet-identity" style={{'--marker-tone':PROVIDER_MAP_TONES.hospital}} />
              <div className="min-w-0"><p className="text-[10px] font-semibold text-muted-foreground">Destination</p><p className="truncate text-xs font-medium">{destination?.label || 'Not assigned'}</p></div>
            </div>
          </div>

          {trackingControl}
          {nextAction && (
            <>
              {nextAction.supportCopy && <p className="mt-2 text-[11px] text-muted-foreground">{nextAction.supportCopy}</p>}
              <div className={`mt-2 grid gap-2 ${isOffer ? 'grid-cols-[0.8fr_1.2fr]' : 'grid-cols-1'}`}>
              {isOffer && (
                <Button type="button" variant="ghost" onClick={handleDecline} disabled={driverAction !== null} className="h-11 rounded-button bg-muted/35" aria-busy={driverAction === 'decline'}>
                  {driverAction === 'decline' ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <XCircle className="mr-2 h-4 w-4" />}
                  {declineArmed ? 'Confirm' : 'Decline'}
                </Button>
              )}
              <Button type="button" variant="ghost" onClick={handlePrimaryAction} disabled={driverAction !== null || nextAction.disabled} className="h-11 rounded-button map-spatial-cta font-semibold" aria-busy={primaryPending}>
                {primaryPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : nextAction.action === 'complete' ? <CheckCircle2 className="mr-2 h-4 w-4" /> : <Navigation className="mr-2 h-4 w-4" />}
                {primaryPending ? nextAction.busyLabel : completionArmed ? 'Confirm complete' : nextAction.label}
              </Button>
              </div>
            </>
          )}
        </>
      ) : assignedAmbulance ? (
        <div><div className="rounded-inner bg-muted/25 px-4 py-4 text-center"><CheckCircle2 className="mx-auto h-5 w-5 text-emerald-600 dark:text-emerald-300" /><p className="mt-2 text-sm font-semibold">Ready for offers</p><p className="mt-1 text-xs text-muted-foreground">Keep location live while on duty</p></div>{trackingControl}</div>
      ) : (
        <div className="rounded-inner bg-amber-500/10 px-4 py-5 text-center"><AlertTriangle className="mx-auto h-5 w-5 text-amber-700 dark:text-amber-200" /><p className="mt-2 text-sm font-semibold">Unit link required</p><p className="mt-1 text-xs text-muted-foreground">Ask your organization admin to staff this account on an ambulance.</p></div>
      )}
    </AppMapSheet>
  );
}
