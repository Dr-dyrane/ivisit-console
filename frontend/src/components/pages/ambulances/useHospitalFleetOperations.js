import { useEffect, useRef, useState } from 'react';
import { driverManagementService as service } from '../../../services/driverManagementService';
import { isValidUUID } from '../../../lib/utils';
import { demoPreviewEnabled } from '../../../lib/supabase';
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
const explicitReject=e=>['P0001','42501','23505','23514','23503','23502','22P02','40001','55P03'].includes(e?.code);
export const canEndDriverDuty=(record,actor)=>Boolean(actor&&['admin','org_admin'].includes(actor.role)&&canStaffUnit(record)&&isValidUUID(record.profile_id)&&Number.isFinite(Date.parse(record.updated_at)));
export function validEndedDuty(row,record,organizationId,prior) {
  return Boolean(row&&prior&&row.id===prior.id&&row.ambulance_id===record?.id&&row.responder_id===prior.responder_id&&row.organization_id===organizationId&&row.duty_role==='driver'&&row.status==='ended'&&row.end_reason==='driver_duty_ended'&&Number.isFinite(Date.parse(row.ends_at))&&Date.parse(row.ends_at)>Date.parse(row.starts_at)&&record.profile_id===null&&record.location_received_at===null&&record.telemetry_lease_expires_at===null&&!record.current_call);
}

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
  const [duty,setDuty]=useState(null);
  const version=useRef(0), inFlight=useRef(false), readinessRequest=useRef(null), latestRefresh=useRef(null);
  useEffect(()=>{
    version.current++;setPhase('idle');setRoster([]);setSelection(null);setOriginal(null);setReadiness(null);setError('');setNotice(null);setReceipt(null);setLoading(false);setDuty(null);
    return ()=>{version.current++;};
  },[actorKey,record?.id]);
  useEffect(()=>{if(!notice)return undefined;const timer=window.setTimeout(()=>setNotice(null),6000);return ()=>window.clearTimeout(timer);},[notice]);
  const panelOpen=phase!=='idle';
  const busy=['staff-saving','staff-end-saving'].includes(phase)||loading&&['staff-uncertain','staff-end-uncertain'].includes(phase);
  const canStaff=canStaffUnit(record);
  const canEndDuty=!demoPreviewEnabled&&canEndDriverDuty(record,actor);
  const exact=async()=>{
    const verified=await readScopedUnit(record,stationId,actor);
    const organizationId=verified.record.organization_id||verified.station?.organization_id;
    if(!isValidUUID(organizationId))throw new Error('Scope could not be verified');
    return {...verified,organizationId};
  };
  const clear=()=>{
    if(inFlight.current)return;
    version.current++;setPhase('idle');setRoster([]);setSelection(null);setOriginal(null);setReadiness(null);setError('');setReceipt(null);setLoading(false);setDuty(null);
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
    else{clear();if(['staff-uncertain','staff-end-uncertain'].includes(phase))void refreshFleet?.();}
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
  const startEndDuty=async()=>{
    if(inFlight.current||!canEndDuty||unit.phase!=='summary')return;
    const seq=++version.current;setPhase('staff-end-review');setDuty(null);setOriginal(null);setLoading(true);setError('');setNotice(null);
    try{
      const {record:current,organizationId}=await exact();
      if(!canEndDriverDuty(current,actor))throw new Error('No idle linked driver');
      const link=await service.getActiveStaffing(current.id,organizationId);
      if(!validStaffing(link,current,organizationId,current.profile_id,link?.id))throw new Error('Duty could not be confirmed');
      const rows=await service.getEligibleResponders(organizationId);
      const driver=Array.isArray(rows)?rows.find(row=>row.responder_id===link.responder_id&&row.provider_type==='driver'&&row.linked_ambulance_id===current.id&&!row.active_request_id):null;
      if(!driver)throw new Error('Driver could not be confirmed');
      if(seq===version.current){setOriginal(current);setDuty({...link,driverName:responderName(driver)});}
    }catch{if(seq===version.current)setError('Current idle duty could not be confirmed. Review the unit again.');}
    finally{if(seq===version.current)setLoading(false);}
  };
  const readEndedDuty=async()=>{
    const {record:current,organizationId}=await exact();
    const ended=await service.getStaffingRecord(duty.id,current.id,organizationId);
    if(!validEndedDuty(ended,current,organizationId,duty))throw new Error('Duty end not confirmed');
    const active=await service.getActiveStaffing(current.id,organizationId);
    if(active)throw new Error('Another active staffing record exists');
    return current;
  };
  const finishDuty=(current,seq)=>{
    if(seq!==version.current)return;
    acceptOperationRecord(current);setPhase('idle');setError('');setDuty(null);setOriginal(null);
    setNotice({label:current.call_sign||'Unit',detail:'Driver duty ended'});void refreshFleet?.();
  };
  const saveEndDuty=async()=>{
    if(demoPreviewEnabled||phase!=='staff-end-review'||!original||!duty||inFlight.current||loading)return;
    const seq=version.current;inFlight.current=true;setPhase('staff-end-saving');setError('');
    let attempted=false,returned;
    try{
      const {record:current,organizationId}=await exact();
      const active=await service.getActiveStaffing(current.id,organizationId);
      if(seq!==version.current)return;
      if(!canEndDriverDuty(current,actor)||current.updated_at!==original.updated_at||current.profile_id!==original.profile_id||
          !validStaffing(active,current,organizationId,duty.responder_id,duty.id)){
        setPhase('staff-end-review');setDuty(null);setOriginal(null);setError('Duty or unit changed. Check again before ending duty.');return;
      }
      attempted=true;
      returned=await service.endDriverDuty({ambulanceId:current.id,staffingId:duty.id,responderId:duty.responder_id,expectedUpdatedAt:current.updated_at});
      if(!returned?.success||returned.ambulance_id!==current.id||returned.responder_id!==duty.responder_id||returned.staffing_id!==duty.id||returned.organization_id!==organizationId||
          returned.profile_id!==null||returned.location_received_at!==null||returned.telemetry_lease_expires_at!==null||!Date.parse(returned.ends_at))throw new Error('Duty end receipt not confirmed');
      if(seq!==version.current)return;
      finishDuty(await readEndedDuty(),seq);
    }catch(e){
      if(seq!==version.current)return;
      if(!attempted||(!returned&&explicitReject(e))){
        setPhase('staff-end-review');setDuty(null);setOriginal(null);
        setError(e?.message==='DRIVER_DUTY_ACTIVE_CARE'?'Resolve this driver’s active care before ending duty.':'Duty was not ended. Check the current unit and assignment.');
      }else{setPhase('staff-end-uncertain');setError('Duty end could not be confirmed. Check the saved state before any retry.');}
    }finally{inFlight.current=false;}
  };
  const checkEndDuty=async()=>{
    if(phase!=='staff-end-uncertain'||!duty||inFlight.current)return;
    const seq=version.current;inFlight.current=true;setLoading(true);
    try{finishDuty(await readEndedDuty(),seq);}
    catch{if(seq===version.current)setError('Duty end could not be confirmed. Return to fleet and review the current record.');}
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
  return {phase,panelOpen,busy,loading,canStaff,canEndDuty,duty,startEndDuty,saveEndDuty,checkEndDuty,roster,selection,original,readiness,error,notice,startStaff,startReadiness,refreshReadiness,select,next,back,clear,save,check};
}
