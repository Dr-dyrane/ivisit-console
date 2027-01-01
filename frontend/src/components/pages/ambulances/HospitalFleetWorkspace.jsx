import {FleetRetirementPanel} from './FleetRetirementPanel';
import { fleetIdentity } from '../../../constants/recordIdentity';
import React, { useEffect, useState } from 'react';
import { Ambulance } from 'lucide-react';
import {ConfirmedActionCard} from '../../console/ConfirmedActionCard';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { useWorkflowSheetNavigation } from '../../mobile/canon/WorkflowSheetNavigation';
import { ConsoleAtlasLayer } from '../../console/WorkspaceStage';
import { useNavigation } from '../../../contexts/NavigationContext';
import { useTabletLayoutMode } from '../../tablet/useTabletLayoutMode';
import { useModalChromeSuppression } from '../../../hooks/useModalChromeSuppression';
import { useHospitalFleetUnit } from './useHospitalFleetUnit';
import {useFleetCurrentRun} from './useFleetCurrentRun';
import { useHospitalFleetOperations } from './useHospitalFleetOperations';
import { HospitalFleetOperationsPanel } from './HospitalFleetOperationsPanel';
import { useFleetContextPeek } from './useFleetContextPeek';
import { FleetContextPeekPanel } from './FleetContextPeekPanel';
import {HospitalPricingSection} from '../../modals/hospital/HospitalPricingSection';
import {ambulanceServicePriceRule} from './ambulancePageModel';
import { HospitalFleetUnitPanel, FleetUnitOverview } from './HospitalFleetUnitPanel';
import { useAmbulanceModalController } from '../../modals/ambulance/useAmbulanceModalController';
import { formatAmbulanceLabel, TYPE_OPTIONS, hasMatchingFleetIdentity } from '../../modals/ambulance/ambulanceModalModel';
import { HospitalWorkflowLayout, WorkFlowPanel, WorkflowActions, WorkflowBack, WorkflowHeading, WorkflowField, WorkflowInput, workflowFieldControlClass, WorkflowPrimary, WorkflowProgress, WorkflowRow, WorkflowGroup } from '../../modals/hospital/HospitalWorkflowLayout';

const typeLabel = type => TYPE_OPTIONS.find(option=>option.value===type)?.label || formatAmbulanceLabel(type);
const unitLabel = unit => unit.call_sign || unit.display_id || 'Unit';
const unitDetail = unit => unit.status==='offline'
  ? 'Not ready yet' : [formatAmbulanceLabel(unit.status,'Status not reported'),typeLabel(unit.type)].join(' · ');

export const HospitalFleetWorkspace = ({ controller, embedded=false, onBack, onLockChange, onDismissLockChange }) => {
  const sheet=useWorkflowSheetNavigation();
  const { state,data,actions,queryFilter,pagination }=controller;
  const {isPhone,isTablet,isDesktop}=useNavigation();
  const tabletLayout=useTabletLayoutMode();
  const wide=!embedded&&(isDesktop||(isTablet&&tabletLayout==='split'));
  const stationId=state.hospitalWorkspaceId;
  const name=state.stationFilterName || 'Hospital';
  const creating=state.modalMode==='create';
  const [unitSection,setUnitSection]=useState('overview');
  const [priceEditing,setPriceEditing]=useState(false),[priceSaving,setPriceSaving]=useState(false);
  const [stage,setStage]=useState('identity');
  const [confirmed,setConfirmed]=useState(null);
  const [deferredId,setDeferredId]=useState(null);
  const [showConfirmation,setShowConfirmation]=useState(false);
  const finish=record=>{
    setDeferredId(embedded && form.assignLater && record.profile_id === null ? record.id : null);
    setConfirmed(record);setShowConfirmation(true);actions.handleModalClose(true);
  };
  const form=useAmbulanceModalController({isOpen:creating,mode:'create',stationId,embedded,listFilter:queryFilter,onClose:actions.handleModalClose,onCreated:finish});
  useEffect(()=>{if(creating){setStage('identity');setShowConfirmation(false);}},[creating]);
  useEffect(()=>{
    if(!showConfirmation)return undefined;
    const timer=window.setTimeout(()=>setShowConfirmation(false),6000);
    return ()=>window.clearTimeout(timer);
  },[showConfirmation]);
  const rows=data.ambulances.filter(unit=>unit.hospital_id===stationId);
  // Confirmed readback can bridge a list refresh, but is never a fabricated row.
  const units=confirmed&&!rows.some(row=>row.id===confirmed.id)?[confirmed,...rows]:rows;
  const unit=useHospitalFleetUnit({stationId,queryFilter,visibleUnits:units,refreshFleet:data.fetchAmbulances,directContext:embedded});
  useEffect(()=>{setUnitSection('overview');setPriceEditing(false);},[unit.record?.id]);
  const ops=useHospitalFleetOperations({unit,stationId,refreshFleet:data.fetchAmbulances});
  const run=useFleetCurrentRun(unit,stationId,creating||unit.busy||unit.editing||ops.panelOpen||unitSection==='pricing');
  const canPeek=wide&&!creating&&Boolean(unit.record)&&(unit.editing||ops.panelOpen)&&!unit.busy&&!unit.uncertain&&!ops.busy&&!ops.loading&&!['staff-uncertain','staff-end-uncertain'].includes(ops.phase);
  const peek=useFleetContextPeek({unit,stationId,allowed:canPeek});
  useModalChromeSuppression(!embedded&&(creating||unit.panelOpen||ops.panelOpen)&&!wide);
  const [retirementBusy,setRetirementBusy]=useState(false);
  const locked=Boolean(retirementBusy||unitSection==='retirement'||run.loading||creating||form.loading||form.unconfirmed||unit.editing||unit.busy||unit.uncertain||ops.busy||ops.phase.startsWith('staff-')||unitSection==='pricing'||priceEditing||priceSaving);
  useEffect(()=>{if(embedded)onLockChange?.(locked);},[embedded,locked,onLockChange]);
  useEffect(()=>()=>{if(embedded)onLockChange?.(false);},[embedded,onLockChange]);
  const dismissLocked=Boolean(retirementBusy||run.loading||form.loading||form.unconfirmed||unit.busy||unit.uncertain||ops.busy||['staff-uncertain','staff-end-uncertain'].includes(ops.phase)||priceSaving);
  useEffect(()=>{if(embedded)onDismissLockChange?.(dismissLocked);},[embedded,dismissLocked,onDismissLockChange]);
  useEffect(()=>()=>{if(embedded)onDismissLockChange?.(false);},[embedded,onDismissLockChange]);
  // Scoped registration and existing unit work are distinct tasks.
  useEffect(()=>{if(creating)unit.reset();/* eslint-disable-next-line react-hooks/exhaustive-deps */},[creating]);
  const duplicate=hasMatchingFleetIdentity(rows,form.formData,stationId);
  const label=form.formData.call_sign.trim(), registration=form.formData.license_plate.trim();
  const identityReady=Boolean(label&&registration&&!duplicate);
  const selectedType=TYPE_OPTIONS.find(option=>option.value===form.formData.type);
  const back=()=>{
    if(form.loading)return;
    if(stage==='identity'||form.unconfirmed){actions.handleModalClose(false);return;}
    if(stage==='review' && form.assignLater)form.selectDriver('');
    setStage(({capability:'identity',assignment:'capability',review:'assignment'})[stage]||'identity');
  };
  const cancel=()=>{if(!form.loading)actions.handleModalClose(false);};
  const next=()=>setStage(({identity:'capability',capability:'assignment',assignment:'review'})[stage]||stage);
  const resultNotice=showConfirmation&&confirmed&&<ConfirmedActionCard title="Saved" detail={unitLabel(confirmed)+(deferredId===confirmed.id?' added without a driver':' added · driver assigned')}/>;
  // A wide overview remains a real disclosure list while creating a draft.
  // Inspect an existing unit without unmounting the form controller or
  // changing its stage; the detail pane returns to that exact draft.
  // Never open another task during a pending or ambiguous write.
  const inspectDuringCreate=creating&&wide&&!form.loading&&!form.unconfirmed;
  const canInspect=!creating||inspectDuringCreate;
  const unitTask=unit;
  const fleetOverview=<>
    <WorkflowHeading title="Ambulances" subtitle={name} onBack={onBack}/>
    {data.loading&&!units.length?<p role="status" className="text-sm text-muted-foreground">Loading ambulances…</p>:
    data.loadError&&!units.length?<div role="alert" className="space-y-2 text-sm"><p>Ambulances could not be loaded.</p><WorkflowBack onClick={data.fetchAmbulances}>Retry</WorkflowBack></div>:
    !units.length?<div data-sheet-empty-state className="grid place-items-center py-8 text-center text-sm text-muted-foreground"><p>No ambulances at this hospital yet.</p></div>:null}
    <WorkflowGroup family="record" iconRows>{units.map(unit=><WorkflowRow {...fleetIdentity.unit} key={unit.id} label={unitLabel(unit)} detail={deferredId===unit.id && unit.profile_id===null?'No driver · Not ready for dispatch':unitDetail(unit)}
      onClick={canInspect?()=>{setShowConfirmation(false);unitTask.open(unit);}:undefined}/>)}</WorkflowGroup>
    {resultNotice}
    {!creating&&!unit.panelOpen&&<WorkflowActions>
      {pagination?.hasNextPage&&<WorkflowBack disabled={data.isFetching} onClick={pagination.nextPage}>More ambulances</WorkflowBack>}
      <WorkflowPrimary disabled={data.loading||Boolean(data.loadError)} onClick={actions.handleCreate}>Add ambulance</WorkflowPrimary>
      {!sheet&&embedded&&onBack&&<WorkflowBack onClick={onBack}>Back to hospital</WorkflowBack>}
    </WorkflowActions>}
  </>;
  const uncertain=Boolean(form.unconfirmed);
  const reviewError = form.registrationError || (
    form.isIsolatedDemo && !form.assignLater && form.rosterError
      ? 'Drivers could not be verified. Go back and retry.'
      : ''
  );
  const pending=form.loading&&stage==='review'&&!uncertain;
  const title=pending?'Saving':uncertain?(form.loading?'Checking registration':'Check registration'):({identity:'Identify vehicle',capability:'Choose capability',assignment:'Assign driver',review:'Review changes'})[stage];
  const createPanel=creating&&<WorkFlowPanel wide={wide} embedded={embedded} onBack={back} backDisabled={form.loading} stepKey={pending?'saving':uncertain?'unconfirmed':stage}>
    <WorkflowHeading compact={!uncertain&&stage==="identity"} title={title} subtitle={name}/>
    {form.registrationError&&stage!=='review'&&<div role="alert" className="rounded-inner bg-amber-500/10 p-3 text-sm">{form.registrationError}</div>}
    {stage==='identity'&&!uncertain&&<>
      <WorkflowProgress step={1} total={3}/>
      <p className="text-sm font-normal">Give the unit a unique label.</p>
      <WorkflowInput focusOnEntry label="Unit label" id="fleet-unit-label" name="call_sign" autoComplete="off" value={form.formData.call_sign} onChange={form.handleChange} placeholder="A04"/>
      <WorkflowInput label="Vehicle registration" id="fleet-registration" name="license_plate" autoComplete="off" value={form.formData.license_plate} onChange={form.handleChange} placeholder="Registration number"/>
      {duplicate&&<p role="alert" className="text-xs text-foreground">This unit label or registration is already in the hospital fleet.</p>}
    </>}
    {stage==='capability'&&!uncertain&&<>
      <WorkflowProgress step={2} total={3}/>
      <p className="text-sm font-normal">Select the documented vehicle capability.</p>
      <WorkflowField label="Care level" htmlFor="fleet-care-level">
        <Select value={form.formData.type} onValueChange={value=>form.updateField('type',value)}>
          <SelectTrigger id="fleet-care-level" aria-label="Care level" className={workflowFieldControlClass}><SelectValue placeholder="Choose care level"/></SelectTrigger>
          <SelectContent>{TYPE_OPTIONS.map(option=><SelectItem key={option.value} value={option.value}>{option.label}</SelectItem>)}</SelectContent>
        </Select></WorkflowField>
    </>}
    {stage==='assignment'&&!uncertain&&<>
      <WorkflowProgress step={3} total={3}/>
      <p className="text-sm font-normal">{form.emptyFirstUnit?'You can register this unit without a driver.':'Choose an available driver.'}</p>
      <WorkflowRow summary {...fleetIdentity.facility} label="Facility" detail={name}/>
      {form.rosterLoading?<p role="status" className="text-sm text-muted-foreground">Checking drivers…</p>:form.rosterError?<><p role="alert" className="text-sm">{form.rosterError}</p><WorkflowBack onClick={form.reloadRoster}>Retry</WorkflowBack></>:<>
        <WorkflowField label="Driver" htmlFor="fleet-create-driver"><Select value={form.driver?.responder_id||''} onValueChange={form.selectDriver}>
          <SelectTrigger id="fleet-create-driver" aria-label="Driver" className={workflowFieldControlClass}><SelectValue placeholder="Choose driver"/></SelectTrigger>
          <SelectContent>{form.roster.map(row=><SelectItem key={row.responder_id} value={row.responder_id}>{row.full_name||row.display_id||'Driver'}</SelectItem>)}</SelectContent>
        </Select></WorkflowField>
        {!form.roster.length&&<p className="text-xs text-muted-foreground">No unassigned drivers are available.{!form.emptyFirstUnit && ' Add or free a driver first.'}</p>}
      </>}
      <WorkflowInput label="Crew notes (optional)" id="fleet-create-crew" name="crew" value={form.formData.crew} onChange={form.handleChange} placeholder="None"/>
      <p className="text-xs text-muted-foreground">{form.emptyFirstUnit?'Leave crew empty to assign later. Dispatch requires a driver.':'Dispatch checks driver and location readiness separately.'}</p>
      {form.loadingHospitals?<p role="status" className="text-sm text-muted-foreground">Checking hospital…</p>:!form.scopedStationReady?<p role="alert" className="text-sm">This hospital could not be verified. Return to the fleet and try again.</p>:null}
    </>}
    {stage==='review'&&!uncertain&&<>
      {reviewError?<div role="alert" className="rounded-inner bg-amber-500/10 p-3 text-sm">{reviewError}</div>:<div className="rounded-inner bg-card p-4"><p className="text-xs font-medium text-muted-foreground">What will change</p><p className="mt-2 text-base font-medium">{form.assignLater ? 'Add '+label+' without a driver.' : 'Add '+label+' and assign the selected driver.'}</p></div>}
      <WorkflowRow {...fleetIdentity.license_plate} label="Vehicle registration" detail={registration}/>
      <WorkflowRow {...fleetIdentity.type} label="Care level" detail={selectedType?.label || 'Not selected'}/>
      <WorkflowRow {...fleetIdentity.responder} label="Driver" detail={form.assignLater?'Not assigned':form.driver?.full_name||form.driver?.display_id||'Not selected'}/>
      {form.assignLater
        ? <p className="text-sm">No crew on duty. This unit cannot be dispatched.</p>
        : <WorkflowRow {...fleetIdentity.crew} label="Crew notes" detail={form.formData.crew.trim()||'None'}/>}
      <p className="text-xs text-muted-foreground">Availability is set by the system. Dispatch readiness is checked separately.</p>
    </>}
    <WorkflowActions>
      {uncertain?<>{form.unconfirmed?.id&&<WorkflowPrimary disabled={form.loading} onClick={form.unconfirmed.canFinish?form.finishRegistration:form.checkRegistration}>{form.loading?'Checking…':form.unconfirmed.canFinish?'Finish driver assignment':'Check saved unit'}</WorkflowPrimary>}<WorkflowBack disabled={form.loading} onClick={cancel}>Return to fleet</WorkflowBack></>:
        stage==='review'?<><WorkflowPrimary aria-busy={pending} disabled={!form.canSubmit||pending} onClick={()=>form.handleSubmit({preventDefault(){}})}>{pending?'Saving…':'Save changes'}</WorkflowPrimary>{!wide&&!embedded&&<WorkflowBack onClick={cancel} disabled={pending}>{pending?'Please wait':'Cancel'}</WorkflowBack>}</>:
        <><WorkflowPrimary onClick={next} disabled={stage==='identity'?!identityReady:stage==='capability'?!selectedType:!form.scopedStationReady||!form.staffingReady}>Continue</WorkflowPrimary>
          {stage==='assignment' && form.emptyFirstUnit &&
            <WorkflowBack disabled={!form.canDeferDriver} onClick={()=>{if(form.deferDriver())setStage('review');}}>Assign later</WorkflowBack>}
        </>}
    </WorkflowActions>
  </WorkFlowPanel>;
  const priceRule=ambulanceServicePriceRule(unit.record?.type);
  const canOpenPrice=unit.station?.id===stationId&&Boolean(stationId&&unit.station?.organization_id&&priceRule);
  const closePricing=()=>{if(!priceSaving){setPriceEditing(false);setUnitSection('overview');}};
  const pricePanel=embedded&&unitSection==='pricing'&&canOpenPrice?<HospitalPricingSection key={stationId+':'+priceRule.type} hospitalId={stationId} scopeRule={priceRule} onBack={closePricing} startOpen workspace embedded onSavingChange={setPriceSaving} onEditingChange={setPriceEditing}/>:null;
  const overview=!creating&&(unit.phase==='summary'||unit.editing)?<FleetUnitOverview unit={unit} ops={ops} contextInspect={canPeek?peek.open:null} name={name} directContext={embedded} onRetirement={()=>setUnitSection('retirement')} section={unitSection} onSectionChange={setUnitSection} onPricing={canOpenPrice?()=>setUnitSection('pricing'):undefined} projection={rows.find(row=>row.id===unit.record?.id)} onOpenRun={run.open} runLoading={run.loading} runError={run.error}/>:fleetOverview;
  const inspectingDraft=creating&&unit.panelOpen;
  const panel=inspectingDraft
    ? <HospitalFleetUnitPanel unit={{...unit,finishView:unit.reset}} wide={wide} embedded={embedded} name={name} returnToDraft/>
    : peek.kind?<FleetContextPeekPanel peek={peek} wide={wide} name={name} readinessContext={ops.phase==='readiness'}/>
    : createPanel||(!creating&&ops.panelOpen?<HospitalFleetOperationsPanel ops={ops} record={unit.record} wide={wide} embedded={embedded} name={name}/>:!creating&&unit.panelOpen?<HospitalFleetUnitPanel unit={unit} wide={wide} embedded={embedded} name={name}/>:null);
  const retirementPanel=embedded&&unitSection==='retirement'&&unit.record?<FleetRetirementPanel unit={unit} onBack={()=>{setUnitSection('overview');void unit.open(unit.record);}} onBusyChange={setRetirementBusy} onRetired={data.fetchAmbulances}/>:null;
  if(embedded)return <div data-fleet-create-workspace data-hospital-fleet-embedded className="min-w-0 space-y-3">{retirementPanel||pricePanel||panel||overview}</div>;
  return <div data-fleet-create-workspace className="relative min-h-[calc(100dvh-4rem)] text-foreground">
    {isDesktop&&<ConsoleAtlasLayer/>}
    <div className={`relative z-10 mx-auto w-full max-w-[1280px] px-4 pt-5 ${(creating||unit.panelOpen||ops.panelOpen)&&!wide?'pb-[calc(1rem+var(--safe-bottom))]':'pb-24 md:pb-10'} ${isPhone?'pt-3':'md:px-6'}`}>
      <HospitalWorkflowLayout wide={wide} overview={overview} panel={panel}/>
    </div>
  </div>;
};
