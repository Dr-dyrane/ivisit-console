import {demoPreviewEnabled,hostedDemoEnabled,localReviewEnabled} from '../../../lib/supabase';
import {getOperationalReadScope} from '../../../utils/operationalReadScope';
import {matchesAssignedUnit} from '../mapViewModel';
import {useSimulatedRide} from '../useSimulatedRide';

import {selectPreviewBasemap} from './previewBasemapPolicy.mjs';

export function selectMapBasemap(privateView, replayLimited, provider, practiceMotion=false) {
  if(privateView)return 'private';
  if (localReviewEnabled && process.env.REACT_APP_IVISIT_KEYLESS_PROVIDER_REVIEW==='true') {
    return selectPreviewBasemap({privateView});
  }
  return replayLimited&&!practiceMotion ? 'limited' : provider;
}

export const demoReplayReadScope=(user,profile)=>JSON.stringify([
  getOperationalReadScope(user,profile),profile?.status,profile?.is_active,
  Array.isArray(profile?.organization_scope?.facilityIds)?[...profile.organization_scope.facilityIds].sort():null,
]);

export function useDemoMapReplay({privateLocationView,loading,error,mapData,roleKind,emergencyRequests,routeEmergency,driverAssignment,user,profile,mappedAmbulances,mappedHospitals,routePrimaryColor,canonicalRoutes}){
  const offlineReplay=localReviewEnabled&&process.env.REACT_APP_IVISIT_MAP_REPLAY==='true';
  const replay=useSimulatedRide({
    enabled:demoPreviewEnabled&&(offlineReplay||hostedDemoEnabled),
    requireMappedRoad:true,
    blocked:privateLocationView||loading||Boolean(error)||!['emergencies','hospitals','ambulances'].every(source=>mapData.sourceState?.[source]?.ready===true),
    role:roleKind,request:emergencyRequests.find(row=>row.id===routeEmergency?.id),
    ownAssignment:Boolean(driverAssignment?.request_id===routeEmergency?.id&&driverAssignment?.responder_id===user?.id&&['accepted','arrived','in_progress'].includes(driverAssignment?.assignment_status)),
    unit:mappedAmbulances.find(unit=>matchesAssignedUnit(routeEmergency,unit)),
    hospital:mappedHospitals.find(item=>item.id===routeEmergency?.hospital_id),
  },demoReplayReadScope(user,profile));
  const frame=replay?.frame;
  const mappedPreview=!frame&&replay?.mappedRoadPositions;
  const practiceMotion=demoPreviewEnabled&&Boolean(replay?.mappedRoadPositions?.length);
  const activeRoutes=practiceMotion?[{
    id:'simulation-'+replay.requestId,kind:'destination',state:'simulated',simulated:true,
    routable:false,color:routePrimaryColor,positions:replay.mappedRoadPositions,
    motion:{requestId:replay.requestId,preview:!frame,second:frame?.time??0,playing:replay.playing,unitId:replay.unitId,arrived:Boolean(frame?.arrived),
      facilityId:routeEmergency?.hospital_id,close:Boolean(frame&&!frame.arrived&&frame.distanceRemaining!==null&&frame.distanceRemaining<=250)},
  }]:frame?.arrived?[]:!frame&&!mappedPreview?canonicalRoutes:[{
    id:'simulation-'+replay.requestId,kind:'destination',state:'simulated',simulated:true,
    color:routePrimaryColor,positions:frame?.positions||mappedPreview,opacity:.92,weight:4,dashed:false,
  }];
  return {replay,offlineReplay,activeRoutes,practiceMotion};
}

export function projectDemoUnits(units,replay){
  if(!replay?.frame)return units;
  return units.map(unit=>unit.id===replay.unitId?{...unit,...replay.frame.point,simulatedVehicle:true}:unit);
}
