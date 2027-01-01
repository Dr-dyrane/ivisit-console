import {canRequestFleetRetirement} from '../../../services/fleetRetirementService';
import {Trash2, LogOut} from 'lucide-react';
import React from 'react';
import {CopilotActionButton,createFleetUnitRequest} from '../../../features/copilot';
import { Ambulance, CreditCard, Hash, Stethoscope, Users, UserCheck, Activity, Route, Check, AlertCircle } from 'lucide-react';
import { formatAmbulanceLabel, TYPE_OPTIONS, crewToText } from '../../modals/ambulance/ambulanceModalModel';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { FLEET_METADATA_FIELDS, canEditMetadata, metadataDisplay, metadataDraft, parseMetadataDraft, metadataProposedDisplay } from './fleetMetadataModel';
import {ConfirmedActionCard} from '../../console/ConfirmedActionCard';
import { useWorkflowSheetNavigation } from '../../mobile/canon/WorkflowSheetNavigation';
import { AmbulanceAvatar } from './AmbulanceList';
import { ambulanceServicePriceRule, getAmbulanceRailModel } from './ambulancePageModel';
import { useFleetReadinessSummary } from './useFleetReadinessSummary';
import { useFleetDriverName } from './useFleetDriverName';
import { formatDayTime } from '../../../utils/dayTime';
import { getAmbulanceStatusIcon, getAmbulanceStatusLabel, getAmbulanceStatusRowTone, getFleetStatus } from '../../../constants/ambulanceStatus';
import { facilityIdentity, fleetIdentity } from '../../../constants/recordIdentity';
import { WorkFlowPanel, WorkflowActions, WorkflowBack, WorkflowHeading, WorkflowField, WorkflowInput, WorkflowTextarea, workflowFieldControlClass, WorkflowPrimary, WorkflowProgress, WorkflowRow, WorkflowGroup } from '../../modals/hospital/HospitalWorkflowLayout';

export const fleetUnitLabel=record=>record?.call_sign||record?.display_id||'Unit';
export const fleetCapability=record=>TYPE_OPTIONS.find(option=>option.value===record?.type)?.label||formatAmbulanceLabel(record?.type,'Not reported');
export const fleetReportedStatus=record=>record?.retired_at?'Retired':getAmbulanceStatusLabel(getFleetStatus(record));
export const fleetStatusIdentity=record=>record?.retired_at?fleetIdentity.status:{icon:getAmbulanceStatusIcon(getFleetStatus(record)),tone:getAmbulanceStatusRowTone(getFleetStatus(record))};
export const fleetRun=record=>record?.current_call?'Linked request':'No active run';
const fleetCrew=record=>crewToText(record?.crew)?'Crew recorded':record?.profile_id?'Responder assigned':'Not reported';
const fleetRegistration=record=>record?.license_plate||'Not reported';

const ReadinessVerdict=({state})=>{
  const ready=state==='ready',notReady=state==='not-ready';
  const label=ready?'Ready':notReady?'Not ready':state==='checking'?'Checking…':state==='unchecked'?'Not checked':'Unavailable';
  return <span data-fleet-readiness-verdict={state} aria-live="polite" className={`inline-flex items-center justify-end gap-1.5 ${ready?'text-emerald-700 dark:text-emerald-300':notReady?'text-amber-700 dark:text-amber-300':'text-muted-foreground'}`}>
    {ready?<Check aria-hidden="true" className="h-4 w-4 shrink-0"/>:notReady?<AlertCircle aria-hidden="true" className="h-4 w-4 shrink-0"/>:null}{label}
  </span>;
};

export const FleetUnitOverview=({unit,ops,contextInspect,name,directContext=false,onTransfer,onOpenRun,runError,runLoading=false,projection,standalone=false,section="overview",onSectionChange,onPricing,onRetirement})=>{
  const sheet=useWorkflowSheetNavigation();
  const {record,notice}=unit;
  const editing=unit.editing||ops?.panelOpen;
  const staffNotice=ops?.notice;
  const linkedName=useFleetDriverName(unit,projection,directContext&&!editing&&section==='overview');
  const liveReadiness=useFleetReadinessSummary(unit,Boolean(record&&!record.retired_at&&!editing&&section==="overview"));
  const readiness=record?.retired_at?"not-ready":liveReadiness;
  const inspect=kind=>contextInspect?()=>contextInspect(kind):undefined;
  if(!record)return null;
  const facts=getAmbulanceRailModel({...record,...(projection?.profile_id===record.profile_id&&record.profile_id?{driver_name:projection.driver_name||linkedName,driver_phone:projection.driver_phone}: {})});
  const copilotRequest=createFleetUnitRequest({name:fleetUnitLabel(record),capability:fleetCapability(record),status:fleetReportedStatus(record),readiness,staffed:Boolean(record.profile_id),currentRun:Boolean(record.current_call),station:unit.station?.name||(!record.hospital_id?'Organization fleet':name)});
  if(directContext){
    const onSectionBack=()=>onSectionChange?.(section==='details'?'overview':'details');
    const heading=section==='details'?'View details':section==='vehicle'?'Vehicle details':section==='record'?'Record and telemetry':fleetUnitLabel(record);
    return <div data-fleet-unit-section={section} className="mx-auto max-w-xl space-y-3">
      <WorkflowHeading title={heading} onBack={section!=='overview'?onSectionBack:standalone?undefined:unit.reset}/>
      {unit.error&&<div role="alert" className="rounded-inner bg-amber-500/10 p-3 text-sm">{unit.error}</div>}
      {staffNotice&&<ConfirmedActionCard title="Saved" detail={staffNotice.label+' · '+staffNotice.detail}/>}
      {!staffNotice&&notice&&<ConfirmedActionCard title="Saved" detail={notice.label+' · '+(notice.detail||notice.registration)}/>}
      {section==='overview'&&<>
        <div className="flex items-center gap-3 px-2" data-fleet-summary-avatar>
          <AmbulanceAvatar size="h-16 w-16" iconSize="h-12 w-12" status={facts.status} type={record.type??null}/>
          <p className="text-sm text-muted-foreground">{fleetCapability(record)}</p>
        </div>
        <WorkflowGroup iconRows family="navigation">
          <WorkflowRow {...fleetStatusIdentity(record)} label="Reported status" detail={fleetReportedStatus(record)} valueOnRight summary/>
          <WorkflowRow {...fleetIdentity.readiness} label="Dispatch readiness" trailingValue={<ReadinessVerdict state={readiness}/>} onClick={!editing&&!record.retired_at?ops?.startReadiness:undefined}/>
          <WorkflowRow {...fleetIdentity.run} label="Current run" valueOnRight metaValue={!record.current_call} detail={runLoading?'Checking…':fleetRun(record)} disabled={runLoading} onClick={!editing&&record.current_call?onOpenRun:undefined}/>
          <WorkflowRow {...fleetIdentity.responder} label="Responder" valueOnRight detail={record.profile_id?facts.driver.label:ops?.canStaff?"Not assigned":"Not available for assignment"} onClick={!editing&&ops?.canStaff?ops.startStaff:undefined}/>
          {!editing&&ops?.canEndDuty&&<WorkflowRow icon={LogOut} label="End driver duty" onClick={ops.startEndDuty}/>}
        </WorkflowGroup>
        {runError&&<p role="alert" className="px-2 py-2 text-xs text-muted-foreground">{runError}</p>}
        <WorkflowGroup family="navigation" iconRows><WorkflowRow {...facilityIdentity.id} label="View details" onClick={!editing?()=>onSectionChange?.('details'):undefined}/></WorkflowGroup>
        {!editing&&<CopilotActionButton compact label="Explain this unit" request={copilotRequest}/>}
        {!sheet&&!editing&&<WorkflowActions><WorkflowBack onClick={unit.reset}>All ambulances</WorkflowBack></WorkflowActions>}
      </>}
      {section==='details'&&<>
        <WorkflowGroup iconRows family="navigation">
          <WorkflowRow {...fleetIdentity.facility} label="Station" valueOnRight detail={unit.station?.name||(!record.hospital_id?'Organization fleet':name)} onClick={!editing?onTransfer:undefined} disclosure={{actionLabel:'Change station'}}/>
        </WorkflowGroup>
        <WorkflowGroup family="navigation" iconRows>
          <WorkflowRow {...fleetIdentity.vehicle} label="Vehicle details" detail={fleetRegistration(record)} valueOnRight onClick={!editing?()=>onSectionChange?.('vehicle'):undefined}/>
          <WorkflowRow {...facilityIdentity.price_range} label="Service pricing" detail={!record.hospital_id?"No assigned station":!ambulanceServicePriceRule(record.type)?"Care level not reported":!onPricing?"Unavailable":undefined} valueOnRight onClick={!editing&&!record.retired_at?onPricing:undefined}/>
          <WorkflowRow {...facilityIdentity.id} label="Record and telemetry" onClick={!editing?()=>onSectionChange?.('record'):undefined}/>
        </WorkflowGroup>
        {!editing&&onRetirement&&canRequestFleetRetirement(record,unit.actor,unit.station)&&<WorkflowGroup iconRows family="navigation"><WorkflowRow icon={Trash2} tone="danger" label="Retire ambulance" onClick={onRetirement}/></WorkflowGroup>}

      </>}
      {section==='vehicle'&&<WorkflowGroup iconRows>
        {FLEET_METADATA_FIELDS.map(item=><WorkflowRow key={item.key} {...fleetIdentity[item.key]} label={item.label} valueOnRight metaValue={!metadataDraft(record,item.key)} detail={item.key==='crew'?(crewToText(record.crew)||fleetCrew(record)):metadataDisplay(record,item.key)} disclosure={{description:item.key==='crew'?'Crew notes do not assign or qualify a responder.':null,actionLabel:`Edit ${item.label.toLowerCase()}`}} onClick={!editing&&canEditMetadata(record,item.key)?()=>unit.goEdit(item.key):undefined}/>)}
      </WorkflowGroup>}
      {section==='record'&&<>
        <WorkflowGroup iconRows>
          <WorkflowRow {...facilityIdentity.id} label="Unit ID" detail={record.display_id||record.id} valueOnRight metaValue copyValue={record.display_id||record.id}/>
          {facts.driver.phone&&<WorkflowRow {...facilityIdentity.phone} label="Driver phone" valueOnRight detail={facts.driver.phone}/>}
          <WorkflowRow {...facilityIdentity.price_range} label="Unit base price (recorded)" detail={facts.basePriceLabel} valueOnRight metaValue={facts.basePriceLabel==='Not set'}/>
          <WorkflowRow {...facilityIdentity.address} label="Position" detail={facts.positionLabel} valueOnRight metaValue/>
          {record.eta&&<WorkflowRow {...facilityIdentity.recordUpdated} label="ETA" detail={formatDayTime(record.eta)} valueOnRight metaValue/>}
          <WorkflowRow {...facilityIdentity.recordUpdated} label="Updated" detail={record.updated_at?formatDayTime(record.updated_at):'Not reported'} valueOnRight metaValue/>
          <WorkflowRow {...facilityIdentity.recordUpdated} label="Commissioned" detail={record.created_at?formatDayTime(record.created_at):'Not reported'} valueOnRight metaValue/>
        </WorkflowGroup>
      </>}
      {!sheet&&section!=='overview'&&<WorkflowActions><WorkflowBack onClick={onSectionBack}>Back to unit</WorkflowBack></WorkflowActions>}
    </div>;
  }
  return <>
    <WorkflowHeading title="Ambulances" subtitle={name}/>
    <WorkflowRow {...fleetIdentity.unit} label={fleetUnitLabel(record)} detail={`${fleetReportedStatus(record)} · ${fleetCapability(record)}`} summary onClick={editing?inspect("unit"):()=>unit.open(record)}/>
    <WorkflowRow {...fleetIdentity.license_plate} label="Registration" detail={fleetRegistration(record)} summary onClick={editing?inspect("registration"):()=>unit.startEdit(true)}/>
    <WorkflowRow {...fleetIdentity.responder} label="Responder" detail={record.profile_id?"Responder linked":ops?.canStaff?"Not assigned":"Not available for assignment"} summary onClick={editing?inspect("responder"):ops?.canStaff?ops.startStaff:undefined}/>
    {!editing&&ops?.canEndDuty&&<WorkflowRow icon={LogOut} label="End driver duty" onClick={ops.startEndDuty}/>}
    <WorkflowRow {...fleetIdentity.readiness} label="Dispatch readiness" trailingValue={<ReadinessVerdict state={readiness}/>} summary onClick={editing?inspect("readiness"):ops?.startReadiness}/>
    <WorkflowRow summary {...fleetIdentity.run} label="Current run" detail={runLoading?'Checking…':fleetRun(record)} disabled={runLoading} onClick={!editing&&record.current_call?onOpenRun:undefined}/>{runError&&<p role="alert" className="text-xs text-muted-foreground">{runError}</p>}
    {staffNotice&&<ConfirmedActionCard title="Saved" detail={staffNotice.label+' · '+staffNotice.detail}/>} 
    {!staffNotice&&notice&&<ConfirmedActionCard title="Saved" detail={notice.label+' · '+(notice.detail||notice.registration)}/>} 
    {!editing&&<CopilotActionButton compact label="Explain this unit" request={copilotRequest}/>}
    {!editing&&<WorkflowActions>{!record.retired_at&&<WorkflowPrimary onClick={unit.startEdit}>Edit ambulance details</WorkflowPrimary>}<WorkflowBack onClick={unit.reset}>All ambulances</WorkflowBack></WorkflowActions>}
  </>;
};

export const HospitalFleetUnitPanel=({unit,wide,name,returnToDraft=false,embedded=false})=>{
  const {phase,record,load,draft,error,uncertain,busy,field,fieldKey}=unit;
  const title=({select:'Select unit',details:'Read details',choose:'Choose detail',edit:field?.title||'Edit details',review:'Review changes',saving:uncertain?'Checking saved change':'Saving',uncertain:fieldKey==='license_plate'?'Check registration':'Check saved change'})[phase];
  if(!unit.panelOpen)return null;
  return <WorkFlowPanel wide={wide} embedded={embedded} onBack={unit.back} backDisabled={busy} stepKey={phase+':'+(unit.selected?.id||'')}>
    <WorkflowHeading compact={["edit","review","saving","uncertain"].includes(phase)} title={title} subtitle={name}/>
    {error&&<div role="alert" className="rounded-inner bg-amber-500/10 p-3 text-sm">{error}</div>}
    {phase==='select'&&<>
      <WorkflowProgress step={1} total={2} label="Details · 1 of 2"/>
      <p className="text-sm font-normal">View one vehicle.</p>
      {load==='loading'?<p role="status" className="text-sm text-muted-foreground">Checking unit…</p>:record&&<>
        <WorkflowRow summary {...fleetIdentity.unit} label={fleetUnitLabel(record)} detail={fleetCapability(record)}/>
        <WorkflowRow summary {...fleetStatusIdentity(record)} label="Reported status" detail={fleetReportedStatus(record)}/>
      </>}
    </>}
    {phase==='details'&&record&&<>
      <WorkflowProgress step={2} total={2} label="Details · 2 of 2"/>
      <p className="text-sm font-normal">View identity, reported status and assignment.</p>
      <WorkflowRow summary {...fleetIdentity.license_plate} label="Registration" detail={fleetRegistration(record)}/>
      <WorkflowRow summary {...fleetIdentity.crew} label="Crew" detail={fleetCrew(record)}/>
      <WorkflowRow summary {...fleetIdentity.run} label="Current run" detail={runLoading?'Checking…':fleetRun(record)} disabled={runLoading} onClick={!editing&&record.current_call?onOpenRun:undefined}/>{runError&&<p role="alert" className="text-xs text-muted-foreground">{runError}</p>}
    </>}
    {phase==='choose'&&record&&<>
      <WorkflowProgress step={1} total={2}/>
      <p className="text-sm font-normal">Select the value to change.</p>
      {FLEET_METADATA_FIELDS.map(item=><WorkflowRow key={item.key} {...fleetIdentity[item.key]} label={item.label} detail={canEditMetadata(record,item.key)?metadataDisplay(record,item.key):item.notes?'Needs separate review':'Available when unit is idle'} onClick={canEditMetadata(record,item.key)?()=>unit.goEdit(item.key):undefined}/>)}
      <p className="text-xs text-muted-foreground">Station assignment remains separate.</p>
    </>}
    {phase==='edit'&&record&&<>
      <WorkflowProgress step={2} total={2}/>
      <p className="text-sm font-normal">{field.prompt}</p>
      {field.select?<WorkflowField label={field.label} htmlFor="fleet-edit-care-level"><Select value={draft} onValueChange={unit.updateDraft}><SelectTrigger id="fleet-edit-care-level" aria-label={field.label} className={workflowFieldControlClass}><SelectValue placeholder="Choose care level"/></SelectTrigger><SelectContent>{TYPE_OPTIONS.map(option=><SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent></Select></WorkflowField>:
      field.notes?<><WorkflowTextarea focusOnEntry label={field.label} id="fleet-edit-crew" value={draft} onChange={event=>unit.updateDraft(event.target.value)} rows={3}/><p className="text-xs text-muted-foreground">Notes do not assign or qualify a responder.</p></>:
      <WorkflowInput focusOnEntry label={field.label} id={fieldKey==='license_plate'?'fleet-edit-registration':'fleet-edit-'+fieldKey} value={draft} onChange={event=>unit.updateDraft(event.target.value)} autoComplete="off"/>}
      {unit.duplicate&&<p role="alert" className="text-xs">{fieldKey==='license_plate'?'This registration is already in the hospital fleet.':'This unit label is already in the hospital fleet.'}</p>}
    </>}
    {['review','saving'].includes(phase)&&!uncertain&&record&&<>
      <div className="rounded-inner bg-card p-4"><p className="text-xs font-medium text-muted-foreground">What will change</p><p className="mt-2 text-base font-medium">{field.label} {field.notes?(metadataDraft(record,fieldKey)||'No notes'):metadataDisplay(record,fieldKey)} → {metadataProposedDisplay(fieldKey,parseMetadataDraft(fieldKey,draft).value)}</p></div>
      <WorkflowRow {...fleetIdentity.unit} label="Unit" detail={fleetUnitLabel(record)}/>
      <p className="text-xs text-muted-foreground">Dispatch status and historical records will remain unchanged.</p>
    </>}
    <WorkflowActions>
      {uncertain?<><WorkflowPrimary disabled={busy} onClick={unit.check}>{busy?'Checking…':fieldKey==='license_plate'?'Check saved registration':'Check saved change'}</WorkflowPrimary><WorkflowBack disabled={busy} onClick={unit.back}>Return to fleet</WorkflowBack></>:
        phase==='select'?<><WorkflowPrimary disabled={load==='loading'} onClick={load==='error'?unit.retry:unit.readDetails}>{load==='error'?'Retry':'Next'}</WorkflowPrimary></>:
        phase==='details'?<><WorkflowPrimary onClick={unit.finishView}>{returnToDraft?'Return to draft':'Done'}</WorkflowPrimary></>:
        phase==='choose'?<><WorkflowPrimary onClick={unit.goEdit}>Continue</WorkflowPrimary></>:
        phase==='edit'?<><WorkflowPrimary disabled={!unit.changed} onClick={unit.review}>Continue</WorkflowPrimary></>:
        <><WorkflowPrimary disabled={busy||!unit.changed} aria-busy={busy} onClick={unit.save}>{busy?'Saving…':'Save changes'}</WorkflowPrimary>{!wide&&!embedded&&<WorkflowBack disabled={busy} onClick={unit.cancelEdit}>{busy?'Please wait':'Cancel'}</WorkflowBack>}</>}
    </WorkflowActions>
  </WorkFlowPanel>;
};
