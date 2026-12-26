import React,{useEffect} from 'react';
import {MobileDetailSheet} from '../../mobile/MobileDetailSheet';
import {FleetUnitOverview,HospitalFleetUnitPanel,fleetUnitLabel} from './HospitalFleetUnitPanel';
import {HospitalFleetOperationsPanel} from './HospitalFleetOperationsPanel';
import {useHospitalFleetUnit} from './useHospitalFleetUnit';
import {useHospitalFleetOperations} from './useHospitalFleetOperations';

// Same exact-record controller, workflow rows, operations and material as the
// Hospital fleet workspace. Standalone access is not a second write pathway.
export const StandaloneFleetUnitSheet=({ambulance,onClose,queryFilter,refreshFleet,embedded=false,onCollapse})=>{
  const stationId=ambulance.hospital_id||null;
  const unit=useHospitalFleetUnit({stationId,queryFilter,visibleUnits:[ambulance],refreshFleet,directContext:true});
  const ops=useHospitalFleetOperations({unit,stationId,refreshFleet});
  useEffect(()=>{
    void unit.open(ambulance);
    // A selected record or actor scope change requires a new exact read,
    // not every local workflow state change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[unit.actorKey,ambulance.id]);
  const blocked=unit.busy||ops.busy;
  const close=()=>{if(!blocked){unit.reset();ops.clear();onClose?.();}};
  const back=()=>{
    if(blocked)return;
    if(ops.panelOpen)ops.back();
    else if(unit.phase==='select'||unit.phase==='idle')close();
    else if(unit.panelOpen)unit.back();
    else close();
  };
  const name=ambulance.hospital_name||ambulance.hospital?.name||ambulance.hospitals?.name||(stationId?'Station':'Organization fleet');
  const content=ops.panelOpen
    ? <HospitalFleetOperationsPanel ops={ops} record={unit.record} embedded name={name}/>
    : unit.panelOpen
      ? <HospitalFleetUnitPanel unit={{...unit,back}} embedded name={name}/>
      : <FleetUnitOverview unit={{...unit,reset:close}} ops={ops} name={name} directContext/>;
  return <MobileDetailSheet isOpen onClose={close} embedded={embedded} onCollapse={onCollapse}
    title={fleetUnitLabel(ambulance)} eyebrow="Fleet unit" workflowActive focusedMaterial
    workflowCloseDisabled={blocked} onWorkflowClose={back} workflow={content}/>;
};
