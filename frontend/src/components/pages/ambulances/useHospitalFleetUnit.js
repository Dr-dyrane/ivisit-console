import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { useAmbulancesMutations } from '../../../hooks/useAmbulancesMutations';
import { getHospital } from '../../../services/hospitalsService';
import { assertAmbulanceWriteScope, filterAmbulanceStationOptions, getAmbulance, getAmbulances, updateAmbulance } from '../../../services/ambulancesService';
import { isValidUUID } from '../../../lib/utils';
import { createNotification, NotificationTypes, NotificationActions } from '../../../services/notificationService';
import { metadataField,metadataDraft,metadataValueMatches,parseMetadataDraft,canEditMetadata,duplicateMetadata,exactMetadataPayload,metadataProposedDisplay } from './fleetMetadataModel';

const normalized=value=>String(value||'').trim().toLowerCase();
const org=value=>value||null;
const sameStation=(row,stationId)=>org(row?.hospital_id)===org(stationId);

// The visible row is not authority by itself. Resolve the exact record and
// facility again through the existing receivers and reject scope drift.
export function isScopedFleetRecord(record, selected, station, stationId, actor) {
  if (!isValidUUID(selected?.id)||!record||record.id!==selected.id||!sameStation(selected,stationId)||!sameStation(record,stationId)||
      org(record.organization_id)!==org(selected.organization_id)) return false;
  // Organization-owned units without a station use the direct ownership edge,
  // never a guessed facility. An organization must be explicitly verified.
  if (stationId==null) return isValidUUID(record.organization_id)&&
      (actor.role==='admin'||(actor.role==='org_admin'&&actor.organization_id===record.organization_id));
  if (station?.id!==stationId) return false;
  if (!filterAmbulanceStationOptions([station],actor).length) return false;
  if (actor.role==='org_admin' && (station.organization_id!==actor.organization_id||
      (record.organization_id&&record.organization_id!==actor.organization_id))) return false;
  return ['admin','org_admin'].includes(actor.role);
}

export const hasDuplicateRegistration=(rows,id,stationId,value)=>rows.some(row=>
  row.id!==id&&sameStation(row,stationId)&&Boolean(normalized(value))&&normalized(row.license_plate)===normalized(value));

export const readScopedUnit=async(selected,stationId,actor)=>{
  if(!isValidUUID(selected?.id)||!sameStation(selected,stationId))throw new Error('Scope cannot be verified');
  const [record,station]=await Promise.all([
    getAmbulance(selected.id),
    stationId==null?Promise.resolve(null):getHospital(stationId,{organizationId:actor.role==='org_admin'?actor.organization_id:undefined})
  ]);
  if(!isScopedFleetRecord(record,selected,station,stationId,actor))throw new Error('Scope cannot be verified');
  return {record,station};
};

export function useHospitalFleetUnit({stationId,queryFilter,visibleUnits,refreshFleet,directContext=false}) {
  const {profile,orgId,isAdmin,isOrgAdmin}=useAuth();
  const actor={id:profile?.id,role:isAdmin()?'admin':isOrgAdmin()?'org_admin':profile?.role,
    organization_id:profile?.organization_id||orgId||null,hospital_ids:Array.isArray(profile?.hospital_ids)?profile.hospital_ids:[],
    organization_scope:profile?.organization_scope||null};
  const actorKey=JSON.stringify([profile?.id,actor.role,actor.organization_id,[...actor.hospital_ids].sort(),[...(Array.isArray(actor.organization_scope?.facilityIds)?actor.organization_scope.facilityIds:[])].sort(),stationId]);
  const [phase,setPhase]=useState('idle');
  const [selected,setSelected]=useState(null);
  const [record,setRecord]=useState(null);
  const [station,setStation]=useState(null);
  const [load,setLoad]=useState('idle');
  const [draft,setDraft]=useState('');
  const [fieldKey,setFieldKey]=useState('license_plate');
  const [error,setError]=useState('');
  const [notice,setNotice]=useState(null);
  const [uncertain,setUncertain]=useState(false);
  const version=useRef(0), inFlight=useRef(false), writeLock=useRef(false);
  const mutation=useAmbulancesMutations({filter:queryFilter,mutationFn:input=>{const {id,payload}=exactMetadataPayload(input);return updateAmbulance(id,payload);}});

  useEffect(()=>{
    version.current++;
    setPhase('idle');setSelected(null);setRecord(null);setStation(null);setLoad('idle');setDraft('');setFieldKey('license_plate');setError('');setNotice(null);setUncertain(false);writeLock.current=false;
    return ()=>{version.current++;};
  },[actorKey]);
  useEffect(()=>{
    if(!notice)return undefined;
    const timer=window.setTimeout(()=>setNotice(null),6000);return ()=>window.clearTimeout(timer);
  },[notice]);

  const editing=['choose','edit','review','saving','uncertain'].includes(phase);
  const panelOpen=phase!=='idle'&&phase!=='summary';
  const busy=phase==='saving';
  const field=metadataField(fieldKey);
  const parsed=parseMetadataDraft(fieldKey,draft);
  const duplicate=Boolean(record&&parsed.valid&&duplicateMetadata(visibleUnits,record.id,stationId,fieldKey,parsed.value));
  const changed=Boolean(record&&canEditMetadata(record,fieldKey)&&parsed.valid&&draft.trim()!==metadataDraft(record,fieldKey)&&!duplicate);
  const reset=()=>{
    if(inFlight.current)return;
    version.current++;writeLock.current=false;setSelected(null);setRecord(null);setStation(null);setLoad('idle');setPhase('idle');setDraft('');setError('');setNotice(null);setUncertain(false);
  };
  const open=async(unit)=>{
    if(inFlight.current||editing||!(visibleUnits.some(row=>row.id===unit?.id&&sameStation(row,stationId))||(phase==='summary'&&record?.id===unit?.id&&sameStation(record,stationId))))return;
    const seq=++version.current;
    setPhase('select');setSelected(unit);setRecord(null);setStation(null);setLoad('loading');setError('');setNotice(null);
    try{
      const {record:next,station:verifiedStation}=await readScopedUnit(unit,stationId,actor);
      if(seq!==version.current)return;
      setRecord(next);setStation(verifiedStation);setLoad('ready');if(directContext)setPhase('summary');
    }catch{
      if(seq!==version.current)return;
      setLoad('error');setError('This ambulance could not be verified. Try again or return to the fleet.');
    }
  };
  const retry=()=>selected&&open(selected);
  const readDetails=()=>{if(load==='ready'&&record)setPhase('details');};
  const finishView=()=>{if(load==='ready'&&record)setPhase('summary');};
  const startEdit=(direct=false)=>{
    if(!record||load!=='ready'||inFlight.current)return;
    setFieldKey('license_plate');setDraft(metadataDraft(record,'license_plate'));setError('');setNotice(null);setUncertain(false);writeLock.current=false;setPhase(direct===true?'edit':'choose');
  };
  const goEdit=(key=fieldKey)=>{
    const nextKey=typeof key==='string'?key:fieldKey;
    if(!canEditMetadata(record,nextKey))return;
    if(nextKey!==fieldKey||directContext&&phase==='summary'){setFieldKey(nextKey);setDraft(metadataDraft(record,nextKey));}
    if(directContext&&phase==='summary'){setNotice(null);setUncertain(false);writeLock.current=false;}
    setError('');setPhase('edit');
  };
  const review=()=>{if(changed){setError('');setPhase('review');}};
  const updateDraft=value=>{if(!inFlight.current&&!writeLock.current){setDraft(value);setError('');}};
  const cancelEdit=()=>{
    if(inFlight.current)return;
    setError('');setUncertain(false);writeLock.current=false;setPhase(record?'summary':'idle');setDraft('');
  };
  const back=()=>{
    if(inFlight.current)return;
    if(phase==='select')reset();
    else if(phase==='details')setPhase('select');
    else if(phase==='choose')cancelEdit();
    else if(phase==='edit'){if(directContext)cancelEdit();else setPhase('choose');}
    else if(phase==='review')setPhase('edit');
    else if(phase==='uncertain'){reset();void refreshFleet?.();}
  };
  const confirm=(next,seq)=>{
    if(seq!==version.current)return;
    setRecord(next);setSelected(next);setPhase('summary');setLoad('ready');setUncertain(false);setError('');
    setNotice({label:next.call_sign||'Unit',registration:next.license_plate,detail:fieldKey==='license_plate'?next.license_plate:fieldKey==='crew'?'Crew notes updated':`${field.label} updated · ${metadataProposedDisplay(fieldKey,parseMetadataDraft(fieldKey,draft).value)}`});
  };
  const save=async()=>{
    if(phase!=='review'||!changed||inFlight.current||writeLock.current||!selected||!record)return;
    const seq=version.current, proposed=parseMetadataDraft(fieldKey,draft).value;
    inFlight.current=true;setPhase('saving');setError('');
    let attempted=false, returned;
    try{
      const {record:current}=await readScopedUnit(selected,stationId,actor);
      if(seq!==version.current)return;
      if(!canEditMetadata(current,fieldKey)||metadataDraft(current,fieldKey)!==metadataDraft(record,fieldKey)){
        setRecord(current);setDraft(metadataDraft(current,fieldKey));setPhase(directContext?'summary':'choose');setError(fieldKey==='license_plate'?'The registration changed. Review the latest value before editing.':'The unit details changed. Review the latest record before editing.');return;
      }
      assertAmbulanceWriteScope({hospital_id:stationId,organization_id:current.organization_id},actor);
      const rows=['license_plate','call_sign'].includes(fieldKey)?await getAmbulances({hospital_id:stationId,organization_id:stationId==null?current.organization_id:undefined,quiet:true}):[];
      if(seq!==version.current)return;
      if(duplicateMetadata(rows,current.id,stationId,fieldKey,proposed)){
        setPhase('edit');setError(fieldKey==='license_plate'?'That registration is already used in this hospital. Choose a different one.':'That unit label is already used in this hospital. Choose a different one.');return;
      }
      attempted=true;writeLock.current=true;
      returned=await mutation.mutateAsync({id:current.id,[fieldKey]:proposed});
      if(!returned||returned.id!==current.id||!metadataValueMatches(returned,fieldKey,proposed))throw new Error('Unconfirmed record');
      const {record:verified}=await readScopedUnit(selected,stationId,actor);
      if(!metadataValueMatches(verified,fieldKey,proposed))throw new Error('Unconfirmed record');
      if(seq!==version.current)return;
      // Keep the existing fleet-update notification after verified success.
      // A notification failure is not a failed registration edit.
      try { await createNotification(NotificationTypes.AMBULANCE,NotificationActions.UPDATED,verified.id,{message:`${verified.call_sign||'Unit'} was updated`}); } catch { /* best effort, existing contract */ }
      confirm(verified,seq);
    }catch(e){
      if(seq!==version.current)return;
      const rejected=attempted&&!returned&&['42501','23505','23514','23502','22P02'].includes(e?.code);
      if(!attempted||rejected){writeLock.current=false;setPhase('review');setError(rejected?(fieldKey==='license_plate'?'The registration was not updated. Review and try again.':'The change was not saved. Review and try again.'):'Could not verify this ambulance or its details. Try again.');}
      else{setUncertain(true);setPhase('uncertain');setError('The update could not be confirmed. Check the saved record before trying again.');}
    }finally{inFlight.current=false;}
  };
  const check=async()=>{
    if(!uncertain||inFlight.current||!selected)return;
    const seq=version.current;
    inFlight.current=true;setPhase('saving');setError('');
    try{
      const {record:next}=await readScopedUnit(selected,stationId,actor);
      if(!metadataValueMatches(next,fieldKey,parseMetadataDraft(fieldKey,draft).value))throw new Error('Unconfirmed record');
      confirm(next,seq);
    }catch{
      if(seq===version.current){setPhase('uncertain');setError('The change could not be confirmed. Return to the fleet and review the latest record.');}
    }finally{inFlight.current=false;}
  };
  const acceptOperationRecord=next=>{
    if(next?.id===record?.id&&sameStation(next,stationId)&&phase==='summary'){
      setRecord(next);setSelected(next);setNotice(null);
    }
  };
  return {actor,actorKey,acceptOperationRecord,field,fieldKey,phase,selected,record,station,load,draft,error,notice,uncertain,busy,editing,panelOpen,duplicate,changed,
    open,retry,reset,readDetails,finishView,startEdit,goEdit,review,updateDraft,save,check,back,cancelEdit};
}
