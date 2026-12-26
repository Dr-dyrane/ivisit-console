import React,{useEffect,useCallback,useRef,useState} from 'react';
import {useAuth} from '../../../contexts/AuthContext';
import {useNavigate} from 'react-router-dom';
import {MobileDetailSheet} from '../../mobile/MobileDetailSheet';
import {DetailRailShell} from '../../console/WorkspaceStage';
import {useWorkflowSheetNavigation,WorkflowSheetNavigationProvider} from '../../mobile/canon/WorkflowSheetNavigation';
import {FleetUnitOverview,HospitalFleetUnitPanel,fleetUnitLabel} from './HospitalFleetUnitPanel';
import {HospitalFleetOperationsPanel} from './HospitalFleetOperationsPanel';
import {useHospitalFleetUnit} from './useHospitalFleetUnit';
import {useHospitalFleetOperations,canStaffUnit} from './useHospitalFleetOperations';
import {FleetStationTransfer} from './FleetStationTransfer';
import {resolveFleetRun} from './fleetCurrentRun';

// The wrapper owns the verified post-transfer record; changing stations
// remounts the exact scope controller instead of trusting an optimistic row.
export const StandaloneFleetUnitSheet=({ambulance,...props})=>{
  const {profile,orgId}=useAuth();
  const principal=JSON.stringify([profile?.id,profile?.role,profile?.organization_id||orgId,[...(profile?.hospital_ids||[])].sort()]);
  return <FleetUnitPrincipal key={principal} ambulance={ambulance} {...props}/>;
};
const FleetUnitPrincipal=({ambulance,...props})=>{
  const [transferred,setTransferred]=useState(null);
  const record=transferred?.id===ambulance.id&&transferred.hospital_id!==ambulance.hospital_id?transferred:ambulance;
  useEffect(()=>{if(transferred?.hospital_id===ambulance.hospital_id)setTransferred(null);},[transferred,ambulance.hospital_id]);
  return <FleetUnitController key={record.id+':'+(record.hospital_id||'org')} ambulance={record} onTransferred={setTransferred} {...props}/>;
};

const FleetUnitController=({ambulance,onClose,queryFilter,refreshFleet,embedded=false,desktop=false,onLockChange,onRecordLock,onTransferred})=>{
  const stationId=ambulance.hospital_id||null;
  const parentSheet=useWorkflowSheetNavigation();
  const navigate=useNavigate();
  const unit=useHospitalFleetUnit({stationId,queryFilter,visibleUnits:[ambulance],refreshFleet,directContext:true});
  const ops=useHospitalFleetOperations({unit,stationId,refreshFleet});
  const [transfer,setTransfer]=useState(false),[transferBusy,setTransferBusy]=useState(false);
  const [runLoading,setRunLoading]=useState(false),[runError,setRunError]=useState('');
  const generation=useRef(0);
  useEffect(()=>{
    generation.current++;setRunError('');setRunLoading(false);setTransfer(false);
    void unit.open(ambulance);
    return()=>{generation.current++;};
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[unit.actorKey,ambulance.id]);
  const blocked=unit.busy||ops.busy||transferBusy||runLoading;
  const locked=blocked||unit.editing||ops.panelOpen||transfer;
  const lastProjection=useRef(null);
  useEffect(()=>{
    const fingerprint=JSON.stringify([ambulance.id,ambulance.updated_at,ambulance.current_call,ambulance.status,ambulance.profile_id]);
    if(lastProjection.current===null){lastProjection.current=fingerprint;return;}
    if(!locked&&unit.phase==='summary'&&lastProjection.current!==fingerprint){
      lastProjection.current=fingerprint;void unit.open(ambulance);
    }
    // Exact refresh only after the directory projection actually changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[ambulance.id,ambulance.updated_at,ambulance.current_call,ambulance.status,ambulance.profile_id,locked,unit.phase]);
  useEffect(()=>{onLockChange?.(locked);onRecordLock?.(ambulance,locked);return()=>{onLockChange?.(false);onRecordLock?.(ambulance,false);};},[locked,onLockChange,onRecordLock,ambulance.id]);
  const close=()=>{if(!blocked){unit.reset();ops.clear();onClose?.();}};
  const back=()=>{
    if(blocked)return;
    if(transfer)setTransfer(false);
    else if(ops.panelOpen)ops.back();
    else if(unit.editing)unit.back();
    else if(embedded){if(parentSheet?.onClose)parentSheet.onClose();else parentSheet?.onCollapse?.();}
    else close();
  };
  const transferDone=useCallback((saved,verified)=>{
    if(saved&&verified){onTransferred(verified);void refreshFleet?.();}
    setTransfer(false);
  },[onTransferred,refreshFleet]);
  const openRun=async()=>{
    if(blocked||!unit.record?.current_call)return;
    const seq=++generation.current;
    setRunLoading(true);setRunError('');
    try{
      const id=await resolveFleetRun(unit.record,stationId,unit.actor);
      if(seq!==generation.current)return;
      if(id)navigate('/emergencies?id='+encodeURIComponent(id));
      else setRunError('The current request could not be verified. Refresh the fleet before opening it.');
    }catch{if(seq===generation.current)setRunError('The current request could not be checked. Try again.');}
    finally{if(seq===generation.current)setRunLoading(false);}
  };
  const name=unit.station?.name||ambulance.hospital_name||ambulance.hospital?.name||ambulance.hospitals?.name||(stationId?'Station':'Organization fleet');
  const content=transfer
    ? <FleetStationTransfer record={unit.record} queryFilter={queryFilter} onDone={transferDone} onBack={()=>setTransfer(false)} onBusyChange={setTransferBusy}/>
    : ops.panelOpen
      ? <HospitalFleetOperationsPanel ops={ops} record={unit.record} embedded name={name}/>
      : unit.panelOpen
        ? <HospitalFleetUnitPanel unit={{...unit,back}} embedded name={name}/>
        : <FleetUnitOverview unit={{...unit,reset:close}} ops={ops} name={name} directContext
          onTransfer={unit.record?.organization_id&&canStaffUnit(unit.record)?()=>setTransfer(true):undefined}
          projection={ambulance} onOpenRun={openRun} runError={runError} runLoading={runLoading}/>;
  if(embedded){
    const body=<WorkflowSheetNavigationProvider {...parentSheet} onClose={parentSheet?.onClose?back:undefined} onCollapse={parentSheet?.onCollapse?()=>{if(!locked)parentSheet.onCollapse();}:undefined} closeDisabled={blocked} collapseDisabled={locked}>
      <div data-testid="ambulances-detail-rail" data-canonical-fleet-detail className="min-w-0 space-y-3">{content}</div>
    </WorkflowSheetNavigationProvider>;
    return desktop?<DetailRailShell workflow canvas edgeFade>{body}</DetailRailShell>:body;
  }
  return <MobileDetailSheet isOpen onClose={back} title={fleetUnitLabel(ambulance)} eyebrow="Fleet unit" workflowActive focusedMaterial
    workflowCloseDisabled={blocked} onWorkflowClose={back} workflow={content}/>;
};
