import { fleetIdentity } from '../../../constants/recordIdentity';
import React from 'react';
import { WorkFlowPanel,WorkflowHeading,WorkflowPrimary,WorkflowBack,WorkflowRow } from '../../modals/hospital/HospitalWorkflowLayout';
import { fleetUnitLabel,fleetReportedStatus,fleetStatusIdentity,fleetCapability,fleetRun } from './HospitalFleetUnitPanel';
import { ReadinessChecks } from './HospitalFleetOperationsPanel';

const titles={unit:'Vehicle details',registration:'Registration',responder:'Current responder',readiness:'Dispatch readiness'};
export const FleetContextPeekPanel=({peek,wide,name,readinessContext=false})=>{
  const {kind,data,loading,error}=peek;
  if(!kind)return null;
  const current=data?.record;
  return <WorkFlowPanel wide={wide} onBack={peek.close} stepKey={'context:'+kind}>
    <WorkflowHeading title={titles[kind]} subtitle={name}/>
    <p className="text-xs text-muted-foreground">{readinessContext?'Your current check is preserved.':'Your current draft is preserved.'}</p>
    {loading?<p role="status" className="text-sm text-muted-foreground">Checking details…</p>:error?<div role="alert" className="rounded-inner bg-amber-500/10 p-3 text-sm">{error}</div>:current&&<>
      {kind==='unit'&&<><WorkflowRow summary {...fleetIdentity.unit} label={fleetUnitLabel(current)} detail={fleetCapability(current)}/><WorkflowRow summary {...fleetStatusIdentity(current)} label="Reported status" detail={fleetReportedStatus(current)}/><WorkflowRow summary {...fleetIdentity.run} label="Current run" detail={fleetRun(current)}/></>}
      {kind==='registration'&&<><WorkflowRow summary {...fleetIdentity.unit} label="Unit" detail={fleetUnitLabel(current)}/><WorkflowRow summary {...fleetIdentity.license_plate} label="Current registration" detail={current.license_plate||'Not reported'}/></>}
      {kind==='responder'&&<><WorkflowRow summary {...fleetIdentity.unit} label="Unit" detail={fleetUnitLabel(current)}/><WorkflowRow summary {...fleetIdentity.responder} label="Assignment" detail={!current.profile_id?'Not assigned':data.staffingConfirmed?'Active responder confirmed':'Responder linked; active staffing not confirmed'}/></>}
      {kind==='readiness'&&data.readiness&&<ReadinessChecks record={current} readiness={data.readiness}/>}
    </>}
    <div className={`mt-auto space-y-1 pt-4 ${error?'':'pb-12'}`}>{error?<><WorkflowPrimary onClick={peek.retry}>Retry</WorkflowPrimary><WorkflowBack onClick={peek.close}>{readinessContext?'Return to readiness':'Return to draft'}</WorkflowBack></>:<WorkflowPrimary onClick={peek.close}>{readinessContext?'Return to readiness':'Return to draft'}</WorkflowPrimary>}</div>
  </WorkFlowPanel>;
};
