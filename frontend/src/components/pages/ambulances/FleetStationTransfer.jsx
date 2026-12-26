import React,{useEffect,useState} from 'react';
import {useAmbulanceModalController} from '../../modals/ambulance/useAmbulanceModalController';
import {WorkflowHeading,WorkflowActions,WorkflowPrimary,WorkflowBack,WorkflowGroup,WorkflowRow,WorkflowField,workflowFieldControlClass} from '../../modals/hospital/HospitalWorkflowLayout';
import {Select,SelectContent,SelectItem,SelectTrigger,SelectValue} from '../../ui/select';
import {fleetIdentity} from '../../../constants/recordIdentity';

// Same existing edit authority, destination checks, exact write/read-back and
// notification path. Only hospital_id can be changed from this focused step.
export function FleetStationTransfer({record,queryFilter,onDone,onBack,onBusyChange}){
  const c=useAmbulanceModalController({isOpen:true,mode:'edit',ambulance:record,listFilter:queryFilter,onClose:()=>{},onEdited:verified=>onDone(true,verified)});
  const [review,setReview]=useState(false);
  useEffect(()=>{onBusyChange(c.loading);return()=>onBusyChange(false);},[c.loading,onBusyChange]);
  const writable=c.canEditField('hospital_id');
  const target=c.editStations.find(row=>row.id===c.formData.hospital_id);
  const canMove=c.canSubmit&&Object.keys(c.editPatch).length===1&&Boolean(c.editPatch.hospital_id);
  return <>
    <WorkflowHeading title={review?'Review station change':'Change station'} onBack={c.loading?undefined:()=>review&&!c.editReceipt?setReview(false):onBack()} backDisabled={c.loading}/>
    {c.registrationError&&<p role="alert" className="rounded-inner bg-amber-500/10 p-3 text-sm">{c.registrationError}</p>}
    {c.loadingHospitals?<p role="status">Checking stations…</p>:c.editNeedsRefresh?<p role="status">Reopen the latest unit before editing.</p>:review||c.editReceipt?
      <WorkflowGroup iconRows><WorkflowRow {...fleetIdentity.unit} label="Unit" valueOnRight detail={record.call_sign||record.display_id}/><WorkflowRow {...fleetIdentity.facility} label="New station" valueOnRight detail={target?.name||'Not verified'}/></WorkflowGroup>:
      writable?<WorkflowField label="Station" htmlFor="fleet-transfer-station"><Select value={c.formData.hospital_id||undefined} onValueChange={value=>c.updateField('hospital_id',value)}><SelectTrigger id="fleet-transfer-station" aria-label="Destination station" className={workflowFieldControlClass}><SelectValue placeholder="Choose station"/></SelectTrigger><SelectContent>{c.editStations.filter(row=>row.id!==record.hospital_id).map(row=><SelectItem key={row.id} value={row.id}>{row.name}</SelectItem>)}</SelectContent></Select></WorkflowField>:
      <p className="text-sm text-muted-foreground">No eligible station change is available for this unit.</p>}
    <p className="mt-3 text-xs text-muted-foreground">Only idle units can change stations within their organization. Dispatch history and responder assignments are not edited here.</p>
    <WorkflowActions>
      {c.editReceipt?<WorkflowPrimary disabled={c.loading} onClick={c.checkEdit}>Check saved change</WorkflowPrimary>:review?<WorkflowPrimary disabled={!canMove||c.loading} onClick={c.handleSubmit}>{c.loading?'Saving…':'Save station'}</WorkflowPrimary>:<WorkflowPrimary disabled={!canMove||c.loading} onClick={()=>setReview(true)}>Continue</WorkflowPrimary>}
      <WorkflowBack disabled={c.loading} onClick={onBack}>Return to unit</WorkflowBack>
    </WorkflowActions>
  </>;
}
