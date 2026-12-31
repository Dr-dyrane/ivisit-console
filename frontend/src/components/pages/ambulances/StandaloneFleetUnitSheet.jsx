import {FleetRetirementPanel} from './FleetRetirementPanel';
import React,{useEffect,useCallback,useRef,useState} from 'react';
import {useAuth} from '../../../contexts/AuthContext';
import {MobileDetailSheet} from '../../mobile/MobileDetailSheet';
import {DetailRailShell} from '../../console/WorkspaceStage';
import {useWorkflowSheetNavigation,WorkflowSheetNavigationProvider} from '../../mobile/canon/WorkflowSheetNavigation';
import {FleetUnitOverview,HospitalFleetUnitPanel,fleetUnitLabel} from './HospitalFleetUnitPanel';
import {HospitalFleetOperationsPanel} from './HospitalFleetOperationsPanel';
import {useHospitalFleetUnit} from './useHospitalFleetUnit';
import {useHospitalFleetOperations,canStaffUnit} from './useHospitalFleetOperations';
import {FleetStationTransfer} from './FleetStationTransfer';
import {HospitalPricingSection} from '../../modals/hospital/HospitalPricingSection';
import {ambulanceServicePriceRule} from './ambulancePageModel';
import {useFleetCurrentRun} from './useFleetCurrentRun';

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

const FleetUnitController=({ambulance,onClose,queryFilter,refreshFleet,embedded=false,desktop=false,onLockChange,onRecordLock,onTransferred,latestProjection})=>{
  const stationId=ambulance.hospital_id||null;
  const parentSheet=useWorkflowSheetNavigation();
  const unit=useHospitalFleetUnit({stationId,queryFilter,visibleUnits:[ambulance],refreshFleet,directContext:true});
  const ops=useHospitalFleetOperations({unit,stationId,refreshFleet});
  const [section,setSection]=useState("overview");
  const [priceSaving,setPriceSaving]=useState(false),[priceEditing,setPriceEditing]=useState(false);
  const [retirementBusy,setRetirementBusy]=useState(false);
  const [transfer,setTransfer]=useState(false),[transferBusy,setTransferBusy]=useState(false);
  const run=useFleetCurrentRun(unit,stationId,unit.busy||ops.busy||transferBusy||transfer||section==='pricing');
  useEffect(()=>{
    setTransfer(false);
    void unit.open(ambulance);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[unit.actorKey,ambulance.id]);
  const blocked=retirementBusy||unit.busy||ops.busy||transferBusy||run.loading||priceSaving;
  const locked=blocked||unit.editing||ops.panelOpen||transfer||(section==='pricing'||section==='retirement')||priceEditing;
  const projection=latestProjection?.id===ambulance.id?latestProjection:ambulance;
  const lastProjection=useRef(null);
  const projectionFingerprint=row=>JSON.stringify([row?.id,row?.hospital_id,row?.updated_at,row?.current_call,row?.status,row?.profile_id]);
  useEffect(()=>{
    const fingerprint=projectionFingerprint(projection);
    if(lastProjection.current===null){lastProjection.current=fingerprint;return;}
    if(!locked&&unit.phase==='summary'&&lastProjection.current!==fingerprint){
      lastProjection.current=fingerprint;
      // The write controller already performed an exact readback. Its matching
      // subscription echo must not remount the summary and erase confirmations.
      if(projectionFingerprint(unit.record)!==fingerprint)void unit.open(ambulance);
    }
    // Exact refresh only after the directory projection actually changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[projection.id,projection.hospital_id,projection.updated_at,projection.current_call,projection.status,projection.profile_id,locked,unit.phase]);
  useEffect(()=>{onLockChange?.(locked);onRecordLock?.(ambulance,locked);return()=>{onLockChange?.(false);onRecordLock?.(ambulance,false);};},[locked,onLockChange,onRecordLock,ambulance.id]);
  const close=()=>{if(!blocked){unit.reset();ops.clear();onClose?.();}};
  const back=()=>{
    if(blocked)return;
    if(transfer)setTransfer(false);
    else if(ops.panelOpen)ops.back();
    else if(unit.editing)unit.back();
    else if(section!=='overview'){setPriceEditing(false);setSection(section==='details'?'overview':'details');}
    else if(embedded){if(parentSheet?.onClose)parentSheet.onClose();else parentSheet?.onCollapse?.();}
    else close();
  };
  const transferDone=useCallback((saved,verified)=>{
    if(saved&&verified){onTransferred({...verified,...(verified.profile_id&&verified.profile_id===ambulance.profile_id?{driver_name:ambulance.driver_name,driver_phone:ambulance.driver_phone}: {})});void refreshFleet?.();}
    setTransfer(false);
  },[onTransferred,refreshFleet,ambulance.profile_id,ambulance.driver_name,ambulance.driver_phone]);
  const name=unit.station?.name||ambulance.hospital_name||ambulance.hospital?.name||ambulance.hospitals?.name||(stationId?'Station':'Organization fleet');
  const priceRule=ambulanceServicePriceRule(unit.record?.type);
  const canOpenPrice=unit.station?.id===stationId&&Boolean(stationId&&unit.station?.organization_id&&priceRule);
  const closePricing=()=>{if(!priceSaving){setPriceEditing(false);setSection('details');}};
  const content=section==='retirement'?<FleetRetirementPanel unit={unit} onBack={()=>{setSection('details');void unit.open(ambulance);}} onBusyChange={setRetirementBusy} onRetired={refreshFleet}/>:section==='pricing'&&canOpenPrice
    ? <HospitalPricingSection key={stationId+':'+priceRule.type} hospitalId={stationId} scopeRule={priceRule} onBack={closePricing} startOpen workspace embedded onSavingChange={setPriceSaving} onEditingChange={setPriceEditing}/>
    : transfer
    ? <FleetStationTransfer record={unit.record} queryFilter={queryFilter} onDone={transferDone} onBack={()=>setTransfer(false)} onBusyChange={setTransferBusy}/>
    : ops.panelOpen
      ? <HospitalFleetOperationsPanel ops={ops} record={unit.record} embedded name={name}/>
      : unit.panelOpen
        ? <HospitalFleetUnitPanel unit={{...unit,back}} embedded name={name}/>
        : <FleetUnitOverview unit={{...unit,reset:close}} ops={ops} name={name} directContext standalone
          onTransfer={unit.record?.organization_id&&canStaffUnit(unit.record)?()=>setTransfer(true):undefined}
          onRetirement={()=>setSection('retirement')} section={section} onSectionChange={setSection} onPricing={canOpenPrice?()=>setSection('pricing'):undefined} projection={projection} onOpenRun={run.open} runError={run.error} runLoading={run.loading}/>;
  if(embedded){
    const body=<WorkflowSheetNavigationProvider {...parentSheet} onClose={parentSheet?.onClose?back:undefined} onCollapse={parentSheet?.onCollapse?()=>{if(!locked)parentSheet.onCollapse();}:undefined} closeDisabled={blocked} collapseDisabled={locked}>
      <div data-testid="ambulances-detail-rail" data-canonical-fleet-detail className="min-w-0 space-y-3">{content}</div>
    </WorkflowSheetNavigationProvider>;
    return desktop?<DetailRailShell workflow canvas edgeFade>{body}</DetailRailShell>:body;
  }
  // Readiness and record summaries remain local; only sustained writes,
  // transfer and pricing/retirement workflows become phone pages.
  const mobileStack=unit.editing||transfer||section==='pricing'||section==='retirement'||(ops.panelOpen&&ops.phase.startsWith('staff-'));
  const recoverCompactStepFocus=!mobileStack&&(ops.phase==='readiness'||(!ops.panelOpen&&!unit.panelOpen&&['details','vehicle'].includes(section)));
  return <MobileDetailSheet isOpen onClose={back} title={fleetUnitLabel(ambulance)} eyebrow="Fleet unit" workflowActive focusedMaterial mobileStack={mobileStack} recoverCompactStepFocus={recoverCompactStepFocus}
    workflowCloseDisabled={blocked} onWorkflowClose={back} workflow={content}/>;
};
