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

// Local presentation preferences, never a dispatch or data permission change.
export const visibilityGroup = marker => marker.type==='hospital'?'facilities':marker.type==='ambulance'?'fleet':marker.data.service_type==='bed'?'beds':'rides';
export const visibilityKey = marker => `${marker.type}:${marker.data.id}`;
export const initialNetworkVisibility = () => ({groups:{facilities:true,fleet:false,beds:false,rides:false},overrides:{},explicit:{}});
export const isMarkerVisible = (state,marker) => state.overrides[visibilityKey(marker)] ?? state.groups[visibilityGroup(marker)] ?? false;
export function setNetworkVisibility(state,markers,visible,group) {
  const overrides={...state.overrides};
  for(const marker of markers) {
    if(group) delete overrides[visibilityKey(marker)];
    else overrides[visibilityKey(marker)]=visible;
  }
  return group?{groups:{...state.groups,[group]:visible},overrides,explicit:{...state.explicit,[group]:true}}:{...state,overrides};
}
export function visibleNetworkProjection({base,network,visibility,selectedMarker,mappedHospitals,mappedAmbulances,processedEmergencies,processedHospitals}) {
  const counts=new Map(network.facilities.map(f=>[f.hospital.id,f.attention]));
  const active=new Set(network.active.map(r=>r.id));
  const merge=(points,type,selected=[])=>{
    const result=new Map(selected.map(data=>[data.id,data]));
    for(const data of points) {
      const marker={type,data},group=visibilityGroup(marker);
      if(!isMarkerVisible(visibility,marker))continue;
      // Default facilities are a browse lens; explicit pins survive focus.
      if(type==='hospital'&&!visibility.explicit[group]&&visibility.overrides[visibilityKey(marker)]===undefined
        &&(selectedMarker||!processedHospitals.some(h=>h.id===data.id)))continue;
      if(!result.has(data.id))result.set(data.id,type==='hospital'?{...data,networkAttention:counts.get(data.id)??null,networkExact:network.exact}:data);
    }
    return [...result.values()];
  };
  return {
    hospitals:merge(mappedHospitals,'hospital',selectedMarker?base.hospitals.filter(h=>h.id===(selectedMarker.type==='hospital'?selectedMarker.data.id:selectedMarker.data.hospital_id)):[]),
    requests:merge(processedEmergencies.filter(r=>active.has(r.id)),'emergency',selectedMarker?base.requests:[]),
    ambulances:merge(mappedAmbulances,'ambulance',selectedMarker?base.ambulances:[]),
  };
}
