import React,{useRef,useState,useEffect} from 'react';
import {Trash2} from 'lucide-react';
import {WorkflowActions,WorkflowBack,WorkflowGroup,WorkflowHeading,WorkflowRow} from '../../modals/hospital/HospitalWorkflowLayout';
import {ConfirmedActionCard} from '../../console/ConfirmedActionCard';
import {readScopedUnit} from './useHospitalFleetUnit';
import {canRequestFleetRetirement,fleetRetirementMessage,retireFleetUnit} from '../../../services/fleetRetirementService';

// One explicit irreversible confirmation. Never silently retry a write.
// Retain the exact timestamp (including database precision) reviewed by the operator.
export function FleetRetirementPanel({unit,onBack,onBusyChange,onRetired}){
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[done,setDone]=useState(false);
 const captured=useRef(unit.record),inFlight=useRef(false),alive=useRef(true);
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;onBusyChange?.(false);};},[onBusyChange]);
 const confirm=async()=>{
  if(inFlight.current||error||done)return;
  inFlight.current=true;setBusy(true);onBusyChange?.(true);
  const record=captured.current,stationId=record.hospital_id||null;
  try{
   const current=await readScopedUnit(record,stationId,unit.actor);
   if(current.record.updated_at!==record.updated_at)throw Object.assign(new Error('Changed'),{code:'40001'});
   if(!canRequestFleetRetirement(current.record,unit.actor,current.station))throw Object.assign(new Error('Unavailable'),{code:'42501'});
   const receipt=await retireFleetUnit(current.record,unit.actor.id,current.station);
   const {record:verified}=await readScopedUnit(record,stationId,unit.actor);
   if(verified.retired_at!==receipt.retired_at||verified.status!=='offline'||verified.profile_id||verified.current_call)throw new Error('Retirement not confirmed');
   if(alive.current){unit.acceptOperationRecord(verified);setDone(true);}
   await onRetired?.();
  }catch(e){if(alive.current)setError(fleetRetirementMessage(e));}
  finally{inFlight.current=false;if(alive.current){setBusy(false);onBusyChange?.(false);}}
 };
 return <div data-fleet-retirement-review className="mx-auto max-w-xl space-y-3">
  <WorkflowHeading title={done?'Ambulance retired':'Retire ambulance'} onBack={busy?undefined:onBack}/>
  {done?<ConfirmedActionCard title="Retired" detail="Removed from the active fleet. History preserved."/>:<>
   <WorkflowGroup iconRows>
    <WorkflowRow icon={Trash2} tone="danger" label="Unit" detail={captured.current.call_sign||captured.current.display_id} valueOnRight summary/>
   </WorkflowGroup>
   <p className="px-2 text-sm text-muted-foreground">Permanently removes this unit from the active fleet and future dispatch. Releases its assigned driver; patient and staffing history stay intact.</p>
   {error&&<p role="alert" className="px-2 text-sm text-muted-foreground">{error}</p>}
  </>}
  <WorkflowActions>
   {!done&&!error&&<button type="button" disabled={busy} aria-busy={busy} onClick={confirm} className="min-h-11 w-full rounded-inner bg-destructive px-4 font-semibold text-destructive-foreground disabled:opacity-50">{busy?'Retiring…':'Retire ambulance'}</button>}
   <WorkflowBack disabled={busy} onClick={onBack}>{done?'Done':error?'Return and review':'Cancel'}</WorkflowBack>
  </WorkflowActions>
 </div>;
}
