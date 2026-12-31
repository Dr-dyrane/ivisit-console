import React, {useEffect, useLayoutEffect, useRef, useState} from 'react';
import { DemoRosterSheet } from '../../pages/users/DemoRosterSheet';
import { InviteUserModal } from '../InviteUserModal';
import { Ambulance, Loader2 } from 'lucide-react';
import { WorkflowRow, WorkflowGroup, WorkflowProgress } from '../hospital/HospitalWorkflowLayout';

import { fleetIdentity } from '../../../constants/recordIdentity';
import { getAmbulanceStatusLabel } from '../../../constants/ambulanceStatus';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../ui/select';
import { WorkflowField, workflowFieldControlClass } from '../../ui/workflow-field';
import { CopyChip } from '../../console/primitives';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { WorkflowSheetHeader, WorkflowSheetNavigationProvider } from '../../mobile/canon/WorkflowSheetNavigation';
import { ModalShell } from '../../ui/ModalShell';
import {
  formatAmbulanceLabel,
  formId, TYPE_OPTIONS,
  getAmbulanceStatusTone,
} from './ambulanceModalModel';
import {
  AmbulanceLinkedWorkSection,
  AmbulanceStationSection,
  AmbulanceStatusSection,
  AmbulanceUnitSection,
} from './AmbulanceModalSections';

export const AmbulanceModalView = ({
  ambulance,
  canSubmit,
  closeModal,
  formData,
  handleChange,
  handleSubmit,
  hospitals,
  isAdminRole,
  showDriverInviteHint = false, pendingPeople, isIsolatedDemo = false,
  isCreate,
  isOpen,
  isView,
  loading,
  loadingHospitals,
  modalTitle,
  selectedStationIsInScope,
  stationName,
  stationOutOfScope,
  status,
  tripOwnedStatus,
  updateField, roster=[], rosterLoading=false, rosterError='', driver, selectDriver, reloadRoster, staffingReady=false,
  assignLater, deferDriver, canDeferDriver, registrationStationReady,
  registrationError, unconfirmed, checkRegistration, finishRegistration,
  editScopeReady=true,canEditField=()=>true,editStations=hospitals,editPatch={},editValid=true,editReceipt,editNeedsRefresh,checkEdit,editOriginal={},
}) => {
  const [stage, setStage] = useState(isCreate ? 'unit' : 'choose');
  const [peopleAction, setPeopleAction] = useState(null);
  const formRef=useRef(null);
  useLayoutEffect(()=>{
    if(!isOpen||!isCreate||peopleAction)return;
    const frame=requestAnimationFrame(()=>{
      const stack=formRef.current?.closest('[data-mobile-stack="true"]');
      if(!stack?.isConnected||document.activeElement!==document.body)return;
      (stack.querySelector('[data-sheet-back]:enabled')||stack.querySelector('[data-sheet-close]:enabled')||stack).focus({preventScroll:true});
    });
    return()=>cancelAnimationFrame(frame);
  },[isOpen,isCreate,stage,peopleAction]);
  const order = ['unit', 'station', 'readiness', 'review'];
  const stageIndex = order.indexOf(stage);
  useEffect(() => {
    setPeopleAction(null);
    if (isOpen) setStage(isCreate ? 'unit' : 'choose');
  }, [isOpen, isCreate, ambulance?.id]);
  const stepAllowed = !loading && (!isCreate?editScopeReady&&editValid&&!editReceipt&&!editNeedsRefresh: (
    stage === 'unit' ? Boolean(formData.call_sign?.trim() && formData.type && formData.license_plate?.trim()) :
    stage === 'station' ? !stationOutOfScope && !loadingHospitals && registrationStationReady :
    stage === 'readiness' ? (!isCreate || staffingReady) : false
  ));
  const continueFlow = () => {
    if (stepAllowed) setStage(isCreate ? order[stageIndex + 1] : 'review');
  };
  const goBack = () => {
    if (!isCreate) setStage('choose');
    else if (stageIndex > 0) setStage(order[stageIndex - 1]);
    else closeModal(false);
  };
  const submitStep = (event) => {
    event.preventDefault();
    if (isView || loading) return;
    if (stage === 'review') {
      if (canSubmit && !loadingHospitals) return handleSubmit(event);
      return;
    }
    continueFlow();
  };
  const modalSubtitle = ambulance?.display_id ? (
    <span className="inline-flex min-w-0 items-center gap-1">
      <span className="truncate">{stationName}</span>
      <span aria-hidden="true">&middot;</span>
      <span
        className="truncate font-mono text-[11px] font-medium tracking-wide"
        title={ambulance.display_id}
      >
        {ambulance.display_id}
      </span>
      <CopyChip value={ambulance.display_id} label="Copy unit ID" />
    </span>
  ) : stationName;

  const statusBadge = (
    <Badge className={`rounded-pill px-3 py-0.5 text-xs font-semibold ${getAmbulanceStatusTone(status)}`}>
      {isCreate?'New unit':getAmbulanceStatusLabel(status)}
    </Badge>
  );

  // Keep the unit draft mounted in its controller. These two local-only
  // choices never select a responder or submit the registration form.
  const canPractice = isOpen && isCreate && stage === 'readiness' && showDriverInviteHint &&
    pendingPeople && registrationStationReady && !stationOutOfScope && !loadingHospitals &&
    !loading && !unconfirmed && !rosterLoading && !rosterError && !roster.length;
  if (canPractice && peopleAction === 'add') return <DemoRosterSheet {...pendingPeople}
    adding preset="driver" onClose={() => setPeopleAction(null)}/>;
  if (canPractice && peopleAction === 'invite') return <InviteUserModal isOpen preset="driver"
    onClose={() => setPeopleAction(null)}/>;

  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => {if(!loading)closeModal(false);}}
      title={isCreate?undefined:modalTitle}
      ariaLabel={isCreate?'Register ambulance':undefined}
      subtitle={isCreate?undefined:modalSubtitle}
      icon={isCreate?undefined:<Ambulance className="h-5 w-5 text-primary" />}
      badge={isCreate?undefined:statusBadge}
      size="lg"
      workflowSheet={isCreate}
      mobileStack={isCreate}
      hideClose={isCreate}
      headerSlot={isCreate?<WorkflowSheetNavigationProvider onClose={()=>{if(!loading)closeModal(false);}} closeDisabled={loading}><div className="px-4 pt-2 md:px-6"><WorkflowSheetHeader title={['Register ambulance','Base station','Driver and crew','Review new unit'][stageIndex]} onBack={stageIndex>0&&!unconfirmed?goBack:undefined} backDisabled={loading}/></div></WorkflowSheetNavigationProvider>:undefined}
      footer={(
        <div className="flex flex-col gap-2 sm:mx-auto sm:w-full sm:max-w-md">
          {unconfirmed && <Button type="button" disabled={loading} onClick={unconfirmed.canFinish?finishRegistration:checkRegistration}>{loading?'Checking…':unconfirmed.canFinish?'Finish driver assignment':'Check saved unit'}</Button>}
          {editReceipt&&<Button type="button" className="h-11 rounded-button bg-foreground text-background hover:bg-foreground/90" disabled={loading} onClick={checkEdit}>{loading?'Checking…':'Check saved change'}</Button>}
          {!unconfirmed && !editReceipt && !editNeedsRefresh && !isView && stage === 'review' && (
            <Button
              type="submit"
              form={formId}
              className="h-11 rounded-button bg-foreground text-background hover:bg-foreground/90"
              disabled={!canSubmit || loadingHospitals}
              aria-busy={loading}
              data-state={loading ? 'saving' : 'idle'}
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {loading ? 'Saving...' : isCreate ? 'Add unit' : 'Save changes'}
            </Button>
          )}
          {!unconfirmed && !editReceipt && !editNeedsRefresh && !isView && !['choose','review'].includes(stage) && !(isCreate && stage==='readiness' && !driver) && (
            <Button type="button" className="h-11 rounded-button bg-foreground text-background hover:bg-foreground/90"
              onClick={continueFlow} disabled={!stepAllowed}>Continue</Button>
          )}
          {isCreate && stage==='readiness' && !unconfirmed && (
            <Button type="button" variant={driver?'ghost':'default'} className="h-11 rounded-button"
              disabled={!canDeferDriver} onClick={()=>{deferDriver();setStage('review');}}>
              Assign later
            </Button>
          )}
          {(!isCreate||unconfirmed)&&<Button type="button" variant="ghost"
            onClick={unconfirmed||editReceipt||editNeedsRefresh||isView || stage === 'choose' ? () => closeModal(Boolean(editReceipt||editNeedsRefresh)) : goBack}
            className="h-11 rounded-button text-muted-foreground hover:bg-muted" disabled={loading}>
            {unconfirmed||editReceipt||editNeedsRefresh?'Return to fleet':isView ? 'Close' : stage === 'choose' || (isCreate && stage === 'unit') ? 'Cancel' : 'Back'}
          </Button>}
        </div>
      )}
    >
      <div className="p-2 pt-1 md:p-8 md:pt-2">
        <form ref={formRef} id={formId} onSubmit={submitStep} className={isView ? 'space-y-6' : 'mx-auto max-w-xl space-y-4'}>
          {isIsolatedDemo && isCreate && stage === 'review' && rosterError && !assignLater && !unconfirmed &&
            <p role="alert">Drivers could not be verified. Go back and retry.</p>}
          {registrationError&&<p role="alert" className="rounded-inner bg-amber-500/10 p-3 text-sm">{registrationError}</p>}
          {!isView && isCreate && (
            <WorkflowProgress step={stageIndex+1} total={order.length}/>
          )}
          {!isView && stage === 'choose' && (
            <div className="space-y-3">
              <h3 className="text-lg font-medium">What would you like to change?</h3>
              {[
                ['unit','Unit details',formData.call_sign || 'Call sign and vehicle',['call_sign','type','vehicle_number','license_plate'].some(canEditField)],
                ['station','Base station',stationName,canEditField('hospital_id')],
                ['readiness','Crew',formData.crew || 'Not listed',canEditField('crew')],
              ].map(([key,label,detail,editable]) => <WorkflowRow key={key} label={label} detail={editable?detail:`${detail} · Read only`} onClick={editable?()=>setStage(key):undefined}/>)}
              {!editScopeReady&&<p role="status" className="text-sm text-muted-foreground">Editing is unavailable until this unit's organization and station can be verified.</p>}
            </div>
          )}
          {!isView && !isCreate && stage==='review'&&<section className="space-y-2" aria-label="Review changes"><h3 className="text-lg font-medium">Review changes</h3>{Object.entries(editPatch).map(([key,value])=><WorkflowRow key={key} label={{call_sign:'Call sign',type:'Care level',vehicle_number:'Vehicle number',license_plate:'Plate',hospital_id:'Base station',crew:'Crew notes'}[key]} detail={`${key==='hospital_id'?(hospitals.find(row=>row.id===editOriginal[key])?.name||'No station'):editOriginal[key]||'Not set'} → ${key==='hospital_id'?stationName:Array.isArray(value)?value.join(', ')||'Clear notes':value||'Clear value'}`}/>)}{!Object.keys(editPatch).length&&<p className="text-sm text-muted-foreground">No changes to save.</p>}</section>}
          {!isView && isCreate && stage === 'review' && (
            <section className="space-y-3" aria-label="Review ambulance">
              <h3 className="sr-only">Review new unit</h3>
              <WorkflowGroup iconRows>
                {[
                  ['call_sign','Call sign',formData.call_sign],['type','Care level',TYPE_OPTIONS.find(option=>option.value===formData.type)?.label||formatAmbulanceLabel(formData.type)],
                  ['vehicle_number','Vehicle number',formData.vehicle_number],['license_plate','Plate',formData.license_plate],
                  ['facility','Base station',stationName],['status','Reported status','Set by system'],
                  ['responder','Driver',assignLater?'Not assigned':driver?.full_name||driver?.display_id],['crew','Crew notes',formData.crew.trim()||'None'],
                ].map(([identity,label,value]) => <WorkflowRow key={label} {...fleetIdentity[identity]} label={label} detail={value||'Not set'} valueOnRight metaValue={!value||identity==='status'} summary/>)}
              </WorkflowGroup>
              {assignLater && <p className="text-sm text-muted-foreground">This unit cannot be dispatched. Open the saved unit and choose Responder to assign a driver.</p>}
              {stationOutOfScope && <p role="alert" className="text-sm text-muted-foreground">Choose a station in your organization before saving.</p>}
            </section>
          )}
          {(isView || stage === 'unit') && <AmbulanceUnitSection
            formData={formData}
            handleChange={handleChange}
            isView={isView}
            isCreate={isCreate}
            updateField={updateField}
            genericEdit={!isView&&!isCreate} canEditField={isCreate?()=>true:canEditField}
          />}
          {(isView || stage === 'station') && <AmbulanceStationSection
            formData={formData}
            handleChange={handleChange}
            hospitals={hospitals}
            isAdminRole={isAdminRole}
            isView={isView}
            isCreate={isCreate}
            loadingHospitals={loadingHospitals}
            selectedStationIsInScope={selectedStationIsInScope}
            stationName={stationName}
            stationOutOfScope={stationOutOfScope}
            updateField={updateField}
            genericEdit={!isView&&!isCreate} canEditField={canEditField} editStations={editStations}
          />}
          {!unconfirmed&&isCreate&&stage==='readiness'&&<div className="space-y-2">
            {rosterLoading?<p role="status">Checking drivers…</p>:rosterError?<><p role="alert">{rosterError}</p><Button type="button" variant="ghost" onClick={reloadRoster}>Retry</Button></>:<WorkflowField label="Driver" htmlFor="registration-driver">
              <Select value={driver?.responder_id||''} onValueChange={selectDriver}><SelectTrigger id="registration-driver" aria-label="Driver" className={workflowFieldControlClass}><SelectValue placeholder="Choose available driver"/></SelectTrigger><SelectContent>{roster.map(row=><SelectItem key={row.responder_id} value={row.responder_id}>{row.full_name||row.display_id||'Driver'}</SelectItem>)}</SelectContent></Select>
            </WorkflowField>}
            {!rosterLoading&&!rosterError&&!roster.length&&<p className="text-xs text-muted-foreground">No eligible, unassigned drivers are available.{showDriverInviteHint && !canPractice && ' To invite a driver, open Users → Add (+) → Invite user. Choose Provider, then Driver.'}</p>}
            {canPractice && <div className="flex flex-wrap gap-2">
              <Button type="button" variant="outline" onClick={()=>setPeopleAction('add')}>Add user</Button>
              <Button type="button" variant="outline" onClick={()=>setPeopleAction('invite')}>Invite user</Button>
            </div>}
            <p className="text-xs text-muted-foreground">{!driver&&'You can save without a driver or crew. Dispatch requires an eligible driver.'}</p>
          </div>}
          {(isView || stage === 'readiness') && <AmbulanceStatusSection
            formData={formData}
            handleChange={handleChange}
            isCreate={isCreate}
            isView={isView}
            status={status}
            tripOwnedStatus={tripOwnedStatus}
            updateField={updateField}
            genericEdit={!isView&&!isCreate} canEditField={canEditField}
          />}
          {isView && <AmbulanceLinkedWorkSection formData={formData} />}
        </form>
      </div>
    </ModalShell>
  );
};
