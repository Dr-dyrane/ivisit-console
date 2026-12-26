import { useEffect, useRef, useState } from 'react';
import { driverManagementService as service } from '../../../services/driverManagementService';
import { isValidUUID } from '../../../lib/utils';
import { readScopedUnit } from './useHospitalFleetUnit';

const allowedIdleStatuses=new Set(['available','offline','maintenance']);
export const canStaffUnit=record=>Boolean(record&&!record.retired_at&&!record.current_call&&allowedIdleStatuses.has(String(record.status||'').toLowerCase()));
export const eligibleRoster=(rows,unit)=>Array.isArray(rows)?rows.filter(row=>
  isValidUUID(row?.responder_id)&&row.provider_type==='driver'&&row.is_available===true&&!row.active_request_id&&
  (!row.linked_ambulance_id||row.linked_ambulance_id===unit.id)&&row.responder_id!==unit.profile_id
):[];
export const responderName=row=>String(row?.full_name||row?.display_id||'Responder').trim()||'Responder';

const readinessFlags=['status_ready','staffed','responder_eligible','organization_ready','facility_ready','organization_match','located','telemetry_fresh','type_supported','no_conflicting_call'];
export function isScopedReadiness(snapshot,record,organizationId){
  return Boolean(snapshot&&snapshot.ambulance_id===record?.id&&snapshot.request_id==null&&snapshot.organization_id===organizationId&&
    typeof snapshot.ready==='boolean'&&readinessFlags.every(key=>typeof snapshot[key]==='boolean')&&
    snapshot.ready===readinessFlags.every(key=>snapshot[key]));
}
export function validStaffing(row,record,organizationId,responderId,expectedId){
  const now=Date.now();
  return Boolean(row&&isValidUUID(row.id)&&(!expectedId||row.id===expectedId)&&row.ambulance_id===record.id&&
    row.responder_id===responderId&&row.organization_id===organizationId&&row.duty_role==='driver'&&row.status==='active'&&
    Number.isFinite(Date.parse(row.starts_at))&&Date.parse(row.starts_at)<=now&&
    (!row.ends_at||Date.parse(row.ends_at)>now)&&record.profile_id===responderId);
}
const explicitReject=e=>['P0001','42501','23505','23514','23503','23502','22P02'].includes(e?.code);

export function useHospitalFleetOperations({unit,stationId,refreshFleet}){
  const {record,actor,actorKey,acceptOperationRecord}=unit;
  const [phase,setPhase]=useState('idle');
  const [roster,setRoster]=useState([]);
  const [selection,setSelection]=useState(null);
  const [original,setOriginal]=useState(null);
  const [readiness,setReadiness]=useState(null);
  const [error,setError]=useState('');
  const [notice,setNotice]=useState(null);
  const [receipt,setReceipt]=useState(null);
  const [loading,setLoading]=useState(false);
  const version=useRef(0), inFlight=useRef(false), readinessRequest=useRef(null), latestRefresh=useRef(null);
  useEffect(()=>{
    version.current++;setPhase('idle');setRoster([]);setSelection(null);setOriginal(null);setReadiness(null);setError('');setNotice(null);setReceipt(null);setLoading(false);
    return ()=>{version.current++;};
  },[actorKey,record?.id]);
  useEffect(()=>{if(!notice)return undefined;const timer=window.setTimeout(()=>setNotice(null),6000);return ()=>window.clearTimeout(timer);},[notice]);
  const panelOpen=phase!=='idle';
  const busy=phase==='staff-saving'||loading&&phase==='staff-uncertain';
  const canStaff=canStaffUnit(record);
  const exact=async()=>{
    const verified=await readScopedUnit(record,stationId,actor);
    const organizationId=verified.record.organization_id||verified.station?.organization_id;
    if(!isValidUUID(organizationId))throw new Error('Scope could not be verified');
    return {...verified,organizationId};
  };
  const clear=()=>{
    if(inFlight.current)return;
    version.current++;setPhase('idle');setRoster([]);setSelection(null);setOriginal(null);setReadiness(null);setError('');setReceipt(null);setLoading(false);
  };
  const startStaff=async()=>{
    if(inFlight.current||!canStaff||unit.phase!=='summary')return;
    const seq=++version.current;setPhase('staff-choose');setLoading(true);setError('');setNotice(null);setSelection(null);setRoster([]);setOriginal(null);setReceipt(null);
    try{
      const {record:current,organizationId}=await exact();
      if(!canStaffUnit(current))throw new Error('Unavailable');
      const rows=await service.getEligibleResponders(organizationId);
      if(seq!==version.current)return;
      setOriginal(current);setRoster(eligibleRoster(rows,current));
    }catch{if(seq===version.current)setError('Available responders could not be checked. Try again or return.');}
    finally{if(seq===version.current)setLoading(false);}
  };
  const select=id=>{if(phase==='staff-choose'&&roster.some(row=>row.responder_id===id)){setSelection(roster.find(row=>row.responder_id===id));setError('');}};
  const next=()=>{if(phase==='staff-choose'&&selection&&original)setPhase('staff-assignment');else if(phase==='staff-assignment'&&selection)setPhase('staff-review');};
  const back=()=>{
    if(inFlight.current)return;
    if(phase==='staff-review')setPhase('staff-assignment');
    else if(phase==='staff-assignment')setPhase('staff-choose');
    else{clear();if(phase==='staff-uncertain')void refreshFleet?.();}
  };
  const verifyStaff=async(expectedId)=>{
    const {record:current,organizationId}=await exact();
    const active=await service.getActiveStaffing(current.id,organizationId);
    if(!validStaffing(active,current,organizationId,selection.responder_id,expectedId))throw new Error('Assignment not confirmed');
    return current;
  };
  const confirm=(current,seq)=>{
    if(seq!==version.current)return;
    acceptOperationRecord(current);setPhase('idle');setError('');setReceipt(null);
    setNotice({label:current.call_sign||'Unit',detail:'Responder assigned'});
    void refreshFleet?.();
  };
  const save=async()=>{
    if(phase!=='staff-review'||!original||!selection||inFlight.current)return;
    const seq=version.current;inFlight.current=true;setPhase('staff-saving');setError('');
    let attempted=false,returned;
    try{
      const {record:current,organizationId}=await exact();
      if(seq!==version.current)return;
      if(!canStaffUnit(current)||current.profile_id!==original.profile_id){
        setPhase('staff-choose');setSelection(null);setRoster([]);setOriginal(null);setError('The unit changed. Check available responders again.');return;
      }
      const rows=await service.getEligibleResponders(organizationId);
      if(seq!==version.current)return;
      if(!eligibleRoster(rows,current).some(row=>row.responder_id===selection.responder_id)){
        setPhase('staff-choose');setSelection(null);setRoster(eligibleRoster(rows,current));setOriginal(current);setError('That responder is no longer available. Choose another.');return;
      }
      attempted=true;
      returned=await service.staffResponder(current.id,selection.responder_id);
      if(!returned||returned.ambulance_id!==current.id||returned.responder_id!==selection.responder_id||!isValidUUID(returned.staffing_id))throw new Error('Assignment not confirmed');
      if(seq!==version.current)return;
      setReceipt(returned.staffing_id);
      const verified=await verifyStaff(returned.staffing_id);
      confirm(verified,seq);
    }catch(e){
      if(seq!==version.current)return;
      if(!attempted||(!returned&&explicitReject(e))){setPhase('staff-review');setError('The assignment was not saved. Review and try again.');}
      else{setPhase('staff-uncertain');setError('The assignment could not be confirmed. Check the saved assignment before trying again.');}
    }finally{inFlight.current=false;}
  };
  const check=async()=>{
    if(phase!=='staff-uncertain'||!selection||inFlight.current)return;
    const seq=version.current;inFlight.current=true;setLoading(true);setError('');
    try{const verified=await verifyStaff(receipt);confirm(verified,seq);}
    catch{if(seq===version.current)setError('The assignment could not be confirmed. Return to the fleet and review the current record.');}
    finally{inFlight.current=false;if(seq===version.current)setLoading(false);}
  };
  const refreshReadiness=async({initial=false}={})=>{
    if(inFlight.current||unit.phase!=='summary'||(!initial&&phase!=='readiness'))return;
    if(!initial&&readinessRequest.current===version.current)return;
    const seq=++version.current;readinessRequest.current=seq;
    if(initial){setPhase('readiness');setReadiness(null);setNotice(null);}
    setLoading(true);setError('');
    try{
      const {record:current,organizationId}=await exact();
      const snapshot=await service.getDispatchReadiness(current.id,null);
      if(!isScopedReadiness(snapshot,current,organizationId))throw new Error('Readiness not confirmed');
      if(seq===version.current){setReadiness(snapshot);acceptOperationRecord(current);}
    }catch{if(seq===version.current){setReadiness(null);setError('Dispatch readiness could not be checked. Try again or return.');}}
    finally{if(readinessRequest.current===seq)readinessRequest.current=null;if(seq===version.current)setLoading(false);}
  };
  const startReadiness=()=>refreshReadiness({initial:true});
  latestRefresh.current=refreshReadiness;
  // Readiness can change without leaving the panel (driver, status, telemetry
  // expiry). Use the authoritative RPC, not the directory's reported status.
  // Stop polling when closed/hidden; a foreground return always revalidates.
  useEffect(()=>{
    if(phase!=='readiness')return undefined;
    const refresh=()=>{if(document.visibilityState!=='hidden')void latestRefresh.current?.();};
    const timer=window.setInterval(refresh,10000);
    window.addEventListener('focus',refresh);
    document.addEventListener('visibilitychange',refresh);
    return ()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
  },[phase,actorKey,record?.id]);
  return {phase,panelOpen,busy,loading,canStaff,roster,selection,original,readiness,error,notice,startStaff,startReadiness,refreshReadiness,select,next,back,clear,save,check};
}
