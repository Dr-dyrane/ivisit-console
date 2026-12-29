import {CANONICAL_EMERGENCY_STATUSES, canonicalizeEmergencyStatus} from '../../utils/emergencyStatus';
import {statusLabel} from '../mobile/mobile-map/mobileMapPresentation';

const priorityValues = ['low','normal','medium','high','urgent','critical'];
export function explainSelectedMapRecord(controller, intent) {
  const marker = controller.selectedMarker;
  if (controller.privateLocationView || controller.loading || controller.error || !marker?.data?.id)
    return 'A selected record is not available in this view.';
  if (marker.type !== 'emergency') {
    if (intent !== 'explain-record') return 'Select a request on the map to check its reported status or priority.';
    const facility = marker.type === 'hospital';
    const source = facility ? 'hospitals' : marker.type === 'ambulance' ? 'ambulances' : null;
    const record = source && controller.mapData?.sourceState?.[source]?.ready === true
      && controller.mapData[source]?.find(row => row.id === marker.data.id);
    if (!record) return 'The selected record is not available in the current map records.';
    if (facility) {
      const available = record.available_beds;
      return Number.isInteger(available) && available >= 0
        ? `Reported available beds: ${available}. Availability is not a booking confirmation.`
        : 'Available beds have not been reported for this facility.';
    }
    const status = ['available','ready','dispatched','busy','offline','maintenance','unavailable'].includes(record.status)
      ? statusLabel(record.status) : 'Not recorded';
    return `Reported unit status: ${status}. Dispatch eligibility is checked separately.`;
  }
  // Resolve fresh evidence from the current scoped feed, not a retained marker snapshot.
  const current = controller.mapData?.sourceState?.emergencies?.ready === true
    && controller.mapData.emergencyRequests?.find(row => row.id === marker.data.id);
  if (!current) return 'The selected request is not available in the current map records.';
  const status = canonicalizeEmergencyStatus(current.status);
  const reported = CANONICAL_EMERGENCY_STATUSES.includes(status) ? statusLabel(status) : 'Not recorded';
  const priority = priorityValues.includes(current.priority) ? statusLabel(current.priority) : 'Not recorded';
  if (intent === 'record-priority') return `Reported priority: ${priority}. Priority is separate from approval and workflow status.`;
  if (intent === 'record-status' || intent === 'explain-record') {
    return [
      intent === 'explain-record'
        ? current.service_type === 'bed' ? 'Bed request.' : current.service_type === 'ambulance' ? 'Ambulance request.' : 'Request type not recorded.'
        : null,
      `Reported request status: ${reported}.`,
      status === 'pending_approval' ? current.service_type === 'ambulance'
        ? 'This ambulance request is awaiting approval; that does not make it dispatch-ready.'
        : current.service_type === 'bed'
          ? 'This bed request is awaiting approval; the reservation is not confirmed.'
          : 'This request is awaiting approval.'
        : null,
      intent === 'explain-record' ? `Reported priority: ${priority}.` : null,
    ].filter(Boolean).join(' ');
  }
  return null;
}
