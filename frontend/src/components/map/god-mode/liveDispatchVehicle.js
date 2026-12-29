import {getRequestTracking} from '../mapViewModel';

const operationalRoles=new Set(['admin','org_admin','dispatcher','driver']);
const activeAssignments=new Set(['accepted','arrived','in_progress']);

// This is decoration of the already-authorized map read, not another GPS or
// route source. Missing, stale or mismatched evidence always leaves the
// existing marker alone. The position only ever changes on a confirmed fix.
export function getLiveDispatchVehicle({request,unit,role,actor,assignment,enabled},now=Date.now()){
  const pickupConfirmed=Date.parse(request?.patient_acknowledged_arrival_at);
  const inMotion=request?.status==='accepted'||request?.status==='in_progress'||
    (request?.status==='arrived'&&Number.isFinite(pickupConfirmed)&&pickupConfirmed<=now);
  if(!enabled||!operationalRoles.has(role)||!actor||!request?.id||!unit?.id||
    request.service_type!=='ambulance'||!inMotion||!request.current_responder_assignment_id||
    !request.responder_id||request.ambulance_id!==unit.id||
    unit.current_call!==request.id||
    (request.assignment_status&&!activeAssignments.has(request.assignment_status))||
    (request.dispatch_organization_id&&request.dispatch_organization_id!==unit.organization_id))return null;
  if(role==='driver'&&(!assignment||assignment.request_id!==request.id||
    assignment.assignment_id!==request.current_responder_assignment_id||
    assignment.ambulance_id!==unit.id||assignment.responder_id!==actor||
    request.responder_id!==actor||!activeAssignments.has(assignment.assignment_status)))return null;

  const tracking=getRequestTracking(request,now);
  if(tracking.state!=='live'||!tracking.point)return null;
  const received=Date.parse(request.responder_location_received_at);
  const lease=Date.parse(request.responder_telemetry_lease_expires_at);
  // Match the canonical clock: explicit lease may end earlier; even an
  // extended lease cannot keep a fix labeled live past the loss threshold.
  const expiresAt=Math.min(received+120001,Number.isFinite(lease)?lease:received+30001);
  const raw=request.responder_heading;
  const heading=typeof raw==='number'&&Number.isFinite(raw)&&raw>=0&&raw<360?raw:null;
  return {...tracking.point,heading,expiresAt,unitId:unit.id};
}

export function decorateLiveDispatchVehicle(units,fix){
  if(!fix)return units;
  return units.map(unit=>unit.id===fix.unitId
    ?{...unit,lat:fix.lat,lng:fix.lng,liveDispatchVehicle:{heading:fix.heading}}
    :unit);
}
