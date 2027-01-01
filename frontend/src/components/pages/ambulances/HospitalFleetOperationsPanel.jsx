import { fleetIdentity } from '../../../constants/recordIdentity';
import React from 'react';
import {CopilotActionButton,createFleetReadinessRequest} from '../../../features/copilot';
import { Check, AlertCircle } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { WorkFlowPanel, WorkflowActions, WorkflowBack, WorkflowField, WorkflowHeading, WorkflowPrimary, WorkflowProgress, WorkflowRow, WorkflowGroup, workflowFieldControlClass } from '../../modals/hospital/HospitalWorkflowLayout';
import { responderName } from './useHospitalFleetOperations';

const label=record=>record?.call_sign||record?.display_id||'Unit';

export const ReadinessChecks=({record,readiness})=><>
        <div role="status" className={`flex items-start gap-3 rounded-inner p-3 ${readiness.ready?'bg-emerald-500/10':'bg-amber-500/10'}`}>
          {readiness.ready?<Check aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300"/>:<AlertCircle aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300"/>}
          <div><p className={`text-sm font-medium ${readiness.ready?'text-emerald-700 dark:text-emerald-300':'text-foreground'}`}>{readiness.ready?'Ready for dispatch':'Not ready for dispatch'}</p><p className={`text-xs ${readiness.ready?'text-emerald-800 dark:text-emerald-300':'text-muted-foreground'}`}>{label(record)} · Current dispatch checks</p></div>
        </div>
        <WorkflowRow summary {...fleetIdentity.vehicle} label="Vehicle and run" detail={[
          readiness.status_ready?'Available':'Not available',
          readiness.type_supported?'Supported type':'Unsupported type',
          readiness.no_conflicting_call?'No conflicting run':'Active conflicting run'
        ].join(' · ')}/>
        <WorkflowRow summary {...fleetIdentity.responder} label="Responder and location" detail={[
          readiness.staffed&&readiness.responder_eligible?'Linked, dispatch-eligible':!readiness.staffed?'No active responder':'Responder not eligible',
          readiness.located&&readiness.telemetry_fresh?'Location current':!readiness.located?'Location missing':'Location needs refreshing'
        ].join(' · ')}/>
        <WorkflowRow summary {...fleetIdentity.facility} label="Hospital and organization" detail={readiness.organization_ready&&readiness.organization_match&&readiness.facility_ready?'Verified for dispatch':[
          !readiness.organization_ready?'Organization not ready':null,
          !readiness.organization_match?'Organization mismatch':null,
          !readiness.facility_ready?'Hospital not eligible':null
        ].filter(Boolean).join(' · ')}/>
        <p className="text-xs text-muted-foreground">Dispatch readiness is separate from identity review and equipment inspection.</p>
</>;

export const HospitalFleetOperationsPanel=({ops,record,wide,name,embedded=false})=>{
  const {phase,selection,roster,readiness,error,loading,busy}=ops;
  if(!ops.panelOpen)return null;
  const title=({ 'staff-choose':record.profile_id?'Change responder':'Choose responder','staff-assignment':'Review assignment','staff-review':'Review changes','staff-saving':'Saving','staff-uncertain':'Check assignment','staff-end-review':'End driver duty','staff-end-saving':'Ending duty…','staff-end-uncertain':'Check ended duty',readiness:'Dispatch readiness'})[phase];
  return <WorkFlowPanel wide={wide} embedded={embedded} onBack={ops.back} backDisabled={busy} stepKey={phase}>
    <WorkflowHeading title={title} subtitle={name}/>
    {error&&<div role="alert" className="rounded-inner bg-amber-500/10 p-3 text-sm">{error}</div>}
    {phase==='staff-choose'&&<>
      <WorkflowProgress step={1} total={2}/>
      <p className="text-sm font-normal">{record.profile_id?'The current driver stays assigned until you confirm a replacement.':'Choose an eligible driver in this organization.'}</p>
      {loading?<p role="status" className="text-sm text-muted-foreground">Checking responders…</p>:roster.length?<>
        <WorkflowField label="Responder" htmlFor="fleet-responder-select">
          <Select value={selection?.responder_id||''} onValueChange={ops.select}>
            <SelectTrigger id="fleet-responder-select" aria-label="Responder" className={workflowFieldControlClass}><SelectValue placeholder="Choose responder"/></SelectTrigger>
            <SelectContent>{roster.map(row=><SelectItem key={row.responder_id} value={row.responder_id}>{responderName(row)}</SelectItem>)}</SelectContent>
          </Select>
        </WorkflowField>
        <WorkflowRow summary {...fleetIdentity.eligibility} label="Eligibility" detail="Driver onboarding confirmed"/>
      </>:!error?<p className="text-sm text-muted-foreground">No eligible unassigned responders are available.</p>:null}
      <p className="text-xs text-muted-foreground">Readiness and equipment checks are separate.</p>
    </>}
    {phase==='staff-assignment'&&selection&&<>
      <WorkflowProgress step={2} total={2}/>
      <p className="text-sm font-normal">Confirm the selected vehicle and responder.</p>
      <WorkflowRow summary {...fleetIdentity.unit} label="Unit" detail={label(record)}/>
      <WorkflowRow summary {...fleetIdentity.responder} label="Responder" detail={responderName(selection)}/>
      {record.profile_id&&<p className="text-sm text-muted-foreground">This replaces the current responder.</p>}
    </>}
    {['staff-review','staff-saving'].includes(phase)&&selection&&<>
      <div className="rounded-inner bg-card p-4"><p className="text-xs font-medium text-muted-foreground">What will change</p><p className="mt-2 text-base font-medium">Assign {responderName(selection)} to {label(record)}.</p></div>
      {record.profile_id&&<p className="text-sm text-muted-foreground">The previous responder assignment will end.</p>}
      <p className="text-xs text-muted-foreground">This does not mark the vehicle ready for dispatch.</p>
    </>}
    {['staff-end-review','staff-end-saving'].includes(phase)&&<>
      {loading?<p role="status" className="text-sm text-muted-foreground">Checking current duty…</p>:ops.duty&&<>
        <WorkflowGroup iconRows family="field">
          <WorkflowRow summary {...fleetIdentity.unit} label="Unit" detail={label(record)} valueOnRight/>
          <WorkflowRow summary {...fleetIdentity.responder} label="Driver" detail={ops.duty.driverName} valueOnRight/>
        </WorkflowGroup>
        <p className="px-2 text-sm text-muted-foreground">The driver is released for another unit. Staffing history stays intact; this unit cannot dispatch until staffed with fresh location data.</p>
      </>}
    </>}
    {phase==='staff-end-uncertain'&&<p className="px-2 text-sm text-muted-foreground">Check the exact saved duty record. Do not submit again while the result is uncertain.</p>}
    {phase==='readiness'&&<>
      {loading&&<p role="status" className="text-xs text-muted-foreground">{readiness?'Refreshing readiness…':'Checking current readiness…'}</p>}
      {readiness&&!loading&&<><ReadinessChecks record={record} readiness={readiness}/><CopilotActionButton compact label="Explain readiness" request={createFleetReadinessRequest({unitLabel:label(record),readiness})}/></>}
      {readiness&&loading&&<div aria-hidden="true" className="opacity-60 pointer-events-none"><ReadinessChecks record={record} readiness={readiness}/></div>}
    </>}
    <WorkflowActions>
      {phase==='staff-choose'?<><WorkflowPrimary disabled={loading||(!(error&&!roster.length)&&!selection)} onClick={error&&!roster.length?ops.startStaff:ops.next}>{error&&!roster.length?'Retry':'Continue'}</WorkflowPrimary></>:
      phase==='staff-assignment'?<><WorkflowPrimary disabled={!selection} onClick={ops.next}>Continue</WorkflowPrimary></>:
      ['staff-review','staff-saving'].includes(phase)?<><WorkflowPrimary disabled={busy||!selection} aria-busy={busy} onClick={ops.save}>{busy?'Saving…':'Save changes'}</WorkflowPrimary>{!wide&&!embedded&&<WorkflowBack disabled={busy} onClick={ops.clear}>{busy?'Please wait':'Cancel'}</WorkflowBack>}</>:
      phase==='staff-end-review'||phase==='staff-end-saving'?<><WorkflowPrimary disabled={busy||loading||(!ops.duty&&!error)} aria-busy={busy} onClick={ops.duty?ops.saveEndDuty:ops.startEndDuty}>{busy?'Ending duty…':ops.duty?'End duty':'Check again'}</WorkflowPrimary><WorkflowBack disabled={busy} onClick={ops.back}>Cancel</WorkflowBack></>:
      phase==='staff-end-uncertain'?<><WorkflowPrimary disabled={busy} onClick={ops.checkEndDuty}>{busy?'Checking…':'Check saved duty'}</WorkflowPrimary><WorkflowBack disabled={busy} onClick={ops.back}>Return to fleet</WorkflowBack></>:
      phase==='staff-uncertain'?<><WorkflowPrimary disabled={busy} onClick={ops.check}>{busy?'Checking…':'Check saved assignment'}</WorkflowPrimary><WorkflowBack disabled={busy} onClick={ops.back}>Return to fleet</WorkflowBack></>:
      <><WorkflowPrimary disabled={loading} onClick={error?ops.startReadiness:ops.clear}>{error?'Retry':'Done'}</WorkflowPrimary>{!error&&<WorkflowBack disabled={loading} onClick={()=>ops.refreshReadiness()}>Refresh checks</WorkflowBack>}</>}
    </WorkflowActions>
  </WorkFlowPanel>;
};
