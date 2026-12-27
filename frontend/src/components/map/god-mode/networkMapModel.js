import { getRequestTracking, matchesAssignedUnit, projectRequestUnit, resolveMapEntityLocation, toMapPoint } from '../mapViewModel';
import { canonicalizeEmergencyStatus, isActiveEmergencyStatus, isTerminalEmergencyStatus } from '../../../utils/emergencyStatus';

// The Requests directory calls pending_approval "Needs attention". Do not
// count every active request, invent a geofence assignment, or infer payment.
export const needsNetworkAttention = request =>
  canonicalizeEmergencyStatus(request?.status) === 'pending_approval';

export function buildNetworkMapModel({ hospitals = [], emergencies = [], sourceState = {}, role = 'admin' } = {}) {
  const active = emergencies.filter(r => isActiveEmergencyStatus(r.status));
  const attention = active.filter(needsNetworkAttention);
  const requestsReady = sourceState.emergencies?.ready === true;
  const requestsPartial = sourceState.emergencies?.partial !== false;
  const hospitalsReady = sourceState.hospitals?.ready === true;
  const hospitalsPartial = sourceState.hospitals?.partial !== false;
  const exact = requestsReady && !requestsPartial && hospitalsReady && !hospitalsPartial;
  const facilities = hospitals.map(hospital => {
    const requests = active.filter(r => r.hospital_id === hospital.id);
    return {
      hospital, requests,
      attention: requestsReady ? requests.filter(needsNetworkAttention).length : null,
    };
  });
  return {active, attention, facilities, exact, requestsReady, hospitalsReady, role,
    unassigned: attention.filter(r => !facilities.some(f => f.hospital.id === r.hospital_id)),
  };
}

export function projectNetworkMarkers({ hospitals = [], requests = [], ambulances = [], selectedMarker, network }) {
  const selected = selectedMarker?.type === 'emergency' ? selectedMarker.data : null;
  const selectedUnit = selectedMarker?.type === 'ambulance' ? selectedMarker.data : null;
  const facilityId = selected?.hospital_id || selectedUnit?.hospital_id;
  const counts = new Map(network.facilities.map(f => [f.hospital.id, f.attention]));
  return {
    hospitals: hospitals.filter(h => !facilityId || h.id === facilityId).map(h => ({
      ...h, networkAttention: counts.get(h.id) ?? null, networkExact: network.exact,
    })),
    requests: selected ? requests.filter(r => r.id === selected.id) : [],
    ambulances: selected ? ambulances.filter(a => matchesAssignedUnit(selected,a)).map(a => projectRequestUnit(selected,a)) :
      selectedUnit ? ambulances.filter(a => a.id === selectedUnit.id) : [],
  };
}

// Deliberately selected authorized records are not constrained to the browse radius.
export function projectScopedNetwork({network,selectedMarker,ambulances,mappedAmbulances,mappedHospitals,processedEmergencies,processedHospitals,filteredRequests,processedAmbulances}) {
  if (!network) return null;
  const request=selectedMarker?.type==='emergency'?selectedMarker.data:null;
  const unit=selectedMarker?.type==='ambulance'?selectedMarker.data:null;
  const units=request ? ambulances.filter(a=>matchesAssignedUnit(request,a) && (getRequestTracking(request).point || (!isTerminalEmergencyStatus(request.status) && (!a.current_call || a.current_call === request.id))))
    .map(a=>projectRequestUnit(request,resolveMapEntityLocation(a)||a)).filter(toMapPoint)
    : unit?mappedAmbulances:processedAmbulances;
  return projectNetworkMarkers({hospitals:selectedMarker?mappedHospitals:processedHospitals,
    requests:request?processedEmergencies:filteredRequests,ambulances:units,selectedMarker,network});
}
