import {demoPreviewEnabled,supabase} from '../lib/supabase';
import {isValidUUID} from '../lib/utils';
import {getCurrentUser} from './authService';

export const fleetRetirementLiveEnabled=process.env.REACT_APP_AMBULANCE_RETIREMENT_ENABLED==='true'&&process.env.REACT_APP_IVISIT_SYNTHETIC_DEMO!=='true'&&!demoPreviewEnabled;
export const fleetRetirementEnabled=Boolean(demoPreviewEnabled||fleetRetirementLiveEnabled);
const idleStatuses=new Set(['available','offline','maintenance','pending_approval']);
export const validRetirementTimestamp=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
export const canRequestFleetRetirement=(record,actor,station=null)=>Boolean(
  fleetRetirementEnabled&&record&&isValidUUID(record.id)&&!record.retired_at&&
  validRetirementTimestamp(record.updated_at)&&!record.current_call&&idleStatuses.has(record.status)&&
  isValidUUID(record.organization_id||station?.organization_id)&&
  (!record.hospital_id||station?.id===record.hospital_id)&&
  (!record.organization_id||!station||record.organization_id===station.organization_id)&&
  (actor?.role==='admin'||actor?.role==='org_admin'&&actor.organization_id===(record.organization_id||station?.organization_id))
);
export const activeFleetOnly=query=>fleetRetirementEnabled?query.is('retired_at',null):query;
export function fleetRetirementMessage(error){
  if(error?.code==='40001')return 'This unit changed. Refresh and review before retiring.';
  if(error?.code==='23514')return 'This unit has an active or unresolved dispatch obligation. Resolve it before retiring.';
  if(error?.code==='55P03')return 'This unit is being updated. Wait and check again.';
  if(error?.code==='42501')return 'Retirement is not authorized for this unit or organization.';
  return 'Retirement could not be confirmed. Check the current unit before retrying.';
}
const unavailable=()=>Object.assign(new Error('Retirement is unavailable.'),{code:'42501'});
export async function retireFleetUnit(record,actorId,station=null){
  if(!fleetRetirementEnabled)throw unavailable();
  const actor=await getCurrentUser({force:true});
  if(!isValidUUID(actorId)||actor?.id!==actorId||!canRequestFleetRetirement(record,actor,station))throw unavailable();
  // Preserve raw database precision; Date.round-trip loses microseconds.
  const {data,error}=await supabase.rpc('retire_ambulance',{p_ambulance_id:record.id,p_expected_updated_at:record.updated_at});
  if(error)throw error;
  if(data?.success!==true||data.ambulance_id!==record.id||data.status!=='offline'||typeof data.already_retired!=='boolean'||
    !validRetirementTimestamp(data.retired_at)||!validRetirementTimestamp(data.updated_at)||
    (!data.already_retired&&(!Number.isSafeInteger(data.released_staffing_count)||data.released_staffing_count<0)))throw new Error('Retirement receipt not confirmed');
  return data;
}
