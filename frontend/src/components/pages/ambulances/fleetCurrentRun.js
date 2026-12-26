import {isValidUUID} from '../../../lib/utils';
import {getEmergencyRequest} from '../../../services/emergencyService';
import {readScopedUnit} from './useHospitalFleetUnit';

// Both directions of the association must agree. RLS and exact fleet scope
// remain authoritative; only the request ID crosses the navigation boundary.
export const matchesFleetRun=(unit,request)=>Boolean(isValidUUID(unit?.current_call)&&
  request?.id===unit.current_call&&request.ambulance_id===unit.id&&
  !['completed','cancelled','canceled','declined'].includes(String(request.status||'').toLowerCase()));

export async function resolveFleetRun(selected,stationId,actor){
  const {record}=await readScopedUnit(selected,stationId,actor);
  if(!isValidUUID(record.current_call)||record.current_call!==selected.current_call)return null;
  const request=await getEmergencyRequest(record.current_call);
  if(!matchesFleetRun(record,request))return null;
  if(actor.role==='org_admin'&&request.dispatch_organization_id&&request.dispatch_organization_id!==actor.organization_id)return null;
  return request.id;
}
