import { useRef } from 'react';
import { HospitalBedActivityCard, projectRecentBedActivity } from './HospitalBedActivityCard';
import { Activity, Ambulance, Bed, Clock, RefreshCw, User } from 'lucide-react';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { Label } from '../../ui/label';
import { formatHospitalDateTime } from './hospitalModalModel';
import { HospitalSection, ReadOnlyStat } from './HospitalModalPrimitives';

export const HospitalCapacitySection = ({
  activeReservations,
  availability,
  formData,
  isView,
  loadBedData,
  loadingReservations,
  reservationError,
}) => {
  const reservationsHeading = useRef(null);
  const recentActivity = !loadingReservations && !reservationError
    ? projectRecentBedActivity(activeReservations, formData.id)
    : null;
  return (
  <HospitalSection icon={<Activity />} title="Bed availability">
    {!isView && (
      <p className="mb-4 rounded-inner bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
        Bed availability updates as requests are handled.
      </p>
    )}
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      <div className="space-y-1">
        <Label className="px-1 text-[10px] font-semibold uppercase text-muted-foreground">Total Beds</Label>
        <div className="relative">
          <Bed className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-500" />
          <ReadOnlyStat value={availability.total} />
        </div>
      </div>
      <div className="space-y-1">
        <Label className="px-1 text-[10px] font-semibold uppercase text-muted-foreground">Available</Label>
        <div className="relative">
          <Bed className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-green-500" />
          <ReadOnlyStat value={availability.available} />
        </div>
      </div>
      <div className="space-y-1">
        <Label className="px-1 text-[10px] font-semibold uppercase text-muted-foreground">ICU available</Label>
        <div className="relative">
          <Bed className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-red-500" />
          <ReadOnlyStat value={formData.icu_beds_available} />
        </div>
      </div>
      <div className="space-y-1">
        <Label className="px-1 text-[10px] font-semibold uppercase text-muted-foreground">Not available</Label>
        <div className="relative">
          <Bed className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-orange-500" />
          <ReadOnlyStat value={availability.unavailable} />
        </div>
      </div>
      <div className="space-y-1">
        <Label className="px-1 text-[10px] font-semibold uppercase text-muted-foreground">Ambulances</Label>
        <div className="relative">
          <Ambulance className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <ReadOnlyStat value={formData.ambulances_count} />
        </div>
      </div>
      <div className="space-y-1">
        <Label className="px-1 text-[10px] font-semibold uppercase text-muted-foreground">ER Wait (min)</Label>
        <div className="relative">
          <Clock className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-yellow-500" />
          <ReadOnlyStat value={formData.emergency_wait_time_minutes} />
        </div>
      </div>
    </div>

    <div className="mt-3 text-[11px] text-muted-foreground">
      Last availability update: {formatHospitalDateTime(formData.last_availability_update)}
    </div>

    {availability.availablePercent !== null && (
      <div className="mt-4 rounded-inner bg-white/5 p-3" aria-live="polite">
        <div className="mb-2 flex items-center justify-between">
          <span className="text-xs font-semibold uppercase text-muted-foreground">Availability</span>
          <span className="text-xs font-bold">{availability.availablePercent}%</span>
        </div>
        <div className="h-2 w-full rounded-pill bg-white/10">
          <div
            className="h-2 rounded-pill bg-green-500"
            style={{ width: `${availability.availablePercent}%` }}
          />
        </div>
        <div className="mt-1 flex justify-between text-[10px] text-muted-foreground">
          <span>{availability.unavailable} not available</span>
          <span>{availability.available} available</span>
        </div>
      </div>
    )}

    {availability.inconsistent && (
      <p className="mt-3 text-sm text-muted-foreground" role="alert">
        Bed counts don’t agree. Check availability before reserving a bed.
      </p>
    )}

    {isView && <HospitalBedActivityCard activity={recentActivity} onView={() => reservationsHeading.current?.focus()} />}
    {isView && (
      <div className="mt-4" aria-live="polite">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bed className="h-4 w-4 text-muted-foreground" />
            <h4 ref={reservationsHeading} tabIndex={-1} className="text-xs font-medium text-muted-foreground">Active reservations</h4>
          </div>
          <Badge className="bg-sky-500/15 text-xs text-sky-700 dark:text-sky-200">
            {loadingReservations ? 'Loading…' : reservationError ? 'Unavailable' : `${activeReservations.length} shown`}
          </Badge>
        </div>

        {reservationError && (
          <div className="mb-3 flex items-center justify-between gap-3 rounded-inner bg-destructive/10 p-3 text-destructive" role="alert">
            <span className="text-xs font-medium">
              {activeReservations.length > 0
                ? 'Reservations did not refresh. Showing the last loaded records.'
                : reservationError}
            </span>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={loadBedData}
              disabled={loadingReservations}
              className="h-8 shrink-0 rounded-button px-3 text-xs"
            >
              <RefreshCw className={`mr-1.5 h-3.5 w-3.5 ${loadingReservations ? 'animate-spin' : ''}`} />
              Retry
            </Button>
          </div>
        )}

        {loadingReservations ? (
          <div className="space-y-2">
            {[1, 2].map((item) => (
              <div key={item} className="h-16 animate-pulse rounded-inner bg-white/5" />
            ))}
          </div>
        ) : activeReservations.length === 0 && !reservationError ? (
          <div className="py-4 text-center text-xs text-muted-foreground">
            No active bed reservations
          </div>
        ) : activeReservations.length > 0 ? (
          <div className="max-h-48 space-y-2 overflow-y-auto">
            {activeReservations.map((reservation) => (
              <div key={reservation.id} className="rounded-inner bg-white/5 p-3">
                <div className="flex items-start justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex items-center gap-2">
                      <User className="h-3 w-3 text-muted-foreground" />
                      <span className="truncate text-sm font-medium">
                        {reservation.patient_name || 'Patient'}
                      </span>
                      <Badge className={`text-xs ${
                        reservation.status === 'in_progress' ? 'bg-orange-500/20 text-orange-500' :
                        reservation.status === 'accepted' ? 'bg-blue-500/20 text-blue-500' :
                        'bg-green-500/20 text-green-500'
                      }`}>
                        {reservation.status_display}
                      </Badge>
                    </div>
                    <div className="space-y-1 text-xs text-muted-foreground">
                      {/* ADOPT-37: emergency_requests carries bed_type; the old
                          bed_category key never exists on these raw rows. */}
                      {reservation.bed_type && <div>Bed: {reservation.bed_type}</div>}
                      {reservation.bed_number && <div>Room: {reservation.bed_number}</div>}
                      <div>Reserved: {new Date(reservation.reserved_at).toLocaleString()}</div>
                    </div>
                  </div>
                  <div className="ml-2 shrink-0">
                    <span className="rounded-pill bg-white/5 px-2 py-1 text-[10px] font-medium text-muted-foreground">
                      Manage in Requests
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    )}
  </HospitalSection>
  );
};
