import { getRequestTracking, matchesAssignedUnit, projectRequestUnit, resolveMapEntityLocation, toMapPoint } from '../mapViewModel';
import { canonicalizeEmergencyStatus, isActiveEmergencyStatus, isTerminalEmergencyStatus } from '../../../utils/emergencyStatus';

// The Requests directory calls pending_approval "Needs attention". Do not
// count every active request, invent a geofence assignment, or infer payment.
export const needsNetworkAttention = request =>
  canonicalizeEmergencyStatus(request?.status) === 'pending_approval';

export function buildNetworkMapModel({ hospitals = [], emergencies = [], sourceState = {}, role = 'admin', scopeKey, directoryActorId, directoryCreate } = {}) {
  const active = emergencies.filter(r => isActiveEmergencyStatus(r.status));
  const attention = active.filter(needsNetworkAttention);
  const requestsReady = sourceState.emergencies?.ready === true;
  const requestsPartial = sourceState.emergencies?.partial !== false;
  const hospitalsReady = sourceState.hospitals?.ready === true;
  const hospitalsPartial = sourceState.hospitals?.partial !== false;
  const requestsExact = requestsReady && !requestsPartial;
  const exact = requestsExact && hospitalsReady && !hospitalsPartial;
  const facilities = hospitals.map(hospital => {
    const requests = active.filter(r => r.hospital_id === hospital.id);
    return {
      hospital, requests,
      attention: requestsReady ? requests.filter(needsNetworkAttention).length : null,
    };
  });
  return {active, attention, facilities, exact, requestsReady, requestsExact, hospitalsReady, role, scopeKey, directoryActorId, directoryCreate, directorySources: { facilities: sourceState.hospitals, fleet: sourceState.ambulances },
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

// Overlay only: never mutate the operator's manual visibility preferences.
export function projectNetworkAttention(projection, network, mappedRequests, selectedMarker) {
  const ids = new Set(network.attention.map(request => request.id));
  const requests = new Map(mappedRequests.filter(request => ids.has(request.id)).map(request => [request.id,request]));
  if (selectedMarker?.type === 'emergency') {
    const selected = projection.requests.find(request => request.id === selectedMarker.data.id);
    if (selected) requests.set(selected.id, selected);
  }
  return {...projection, requests:[...requests.values()]};
}

// Context is scoped to the already-loaded records. Incomplete coverage never
// turns a zero into a claim that there are no requests or facilities.
export function networkShortcutContext(network, units = [], target) {
  const scopedCount = (n, ready, exact, suffix, singular=suffix) => !ready ? 'Unavailable' :
    exact ? `${n} ${n===1?singular:suffix}` : n ? `${n}+ ${suffix}` : 'Not confirmed';
  const requests = network.active || [];
  const requestContext = (type, suffix, singular=suffix) => scopedCount(requests.filter(r=>r.service_type===type).length,
    network.requestsReady, network.requestsExact, suffix,singular);
  if(target==='rides')return requestContext('ambulance','active');
  if(target==='beds')return requestContext('bed','requests','request');
  if(target==='facilities')return scopedCount((network.facilities || []).length,network.hospitalsReady,
    network.directorySources?.facilities?.partial===false,'facilities','facility');
  if(target==='fleet')return scopedCount(units.length,network.directorySources?.fleet?.ready===true,
    network.directorySources?.fleet?.partial===false,'units','unit');
  if(target==='need')return !network.requestsReady?'Unavailable':(network.attention || []).length?'Review':network.requestsExact?'Clear':'Not confirmed';
  return '';
}

// Rank shortcuts using only the records already authorized for this view.
// Rank by the highest-priority observed state, not the size of a busy queue.
export function rankNetworkShortcuts(network, units = []) {
  const role = network.role;
  const baseOrder = role==='provider' ? ['beds','rides','facilities'] :
    role==='dispatcher' ? ['rides','fleet','beds','facilities','need'] :
      ['facilities','rides','beds','fleet','need'];
  const requests = network.requestsReady ? (network.active || []) : [];
  const attention = requests.filter(needsNetworkAttention);
  const operational = requests.filter(r=>!needsNetworkAttention(r));
  const support = group => requests.filter(r=>r.service_type===group);
  const requestScore = group => support(group).some(needsNetworkAttention) ? 3 :
    operational.some(r=>r.service_type===group) ? 2 : 0;
  const assignedUnit = operational.some(r=>r.service_type==='ambulance' && units.some(unit=>matchesAssignedUnit(r,unit)));
  const scopedFacility = r=>(network.facilities || []).some(f=>f.hospital.id===r.hospital_id);
  const scoring = {
    need: attention.length ? 5 : -1,
    rides: requestScore('ambulance'),
    beds: requestScore('bed'),
    facilities: network.hospitalsReady && attention.some(scopedFacility) ? 2 :
      network.hospitalsReady && network.facilities?.length ? 1 : 0,
    fleet: assignedUnit ? 2 : 0,
  };
  const ranked = [...baseOrder].sort((a,b)=>scoring[b]-scoring[a]);
  let importance = 0;
  return ranked.map(target=>{
    if(target==='need' && scoring.need>0)return {target,emphasis:'attention',count:attention.length};
    return {target,emphasis:scoring[target]>0 ? (['high','normal','low'][Math.min(importance++,2)]) : 'quiet'};
  });
}
