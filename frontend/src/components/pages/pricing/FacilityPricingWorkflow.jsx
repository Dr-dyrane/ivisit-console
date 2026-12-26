import React,{useEffect,useState} from 'react';
import {Building2} from 'lucide-react';
import {MobileDetailSheet} from '../../mobile/MobileDetailSheet';
import {HospitalPricingSection} from '../../modals/hospital/HospitalPricingSection';
import {WorkflowGroup,WorkflowHeading,WorkflowPrimary,WorkflowRow} from '../../modals/hospital/HospitalWorkflowLayout';
import {listPricingFacilities} from '../../../services/pricing/facilityPricing';

// A facility is selected explicitly before any editor or mutation is reachable.
export function FacilityPricingWorkflow({entry,onClose,onConfirmed}){
 const [facilityId,setFacilityId]=useState(entry.facilityId||null);
 const [facilities,setFacilities]=useState(null);
 const [error,setError]=useState(false);
 const [retry,setRetry]=useState(0);
 const [saving,setSaving]=useState(false);
 useEffect(()=>{
  if(facilityId)return;
  let active=true;
  setError(false);setFacilities(null);
  listPricingFacilities().then(rows=>{if(active)setFacilities(rows);}).catch(()=>{if(active)setError(true);});
  return()=>{active=false;};
 },[facilityId,retry]);
 const close=()=>{if(!saving)onClose();};
 const workflow=facilityId?<HospitalPricingSection key={facilityId} hospitalId={facilityId} initialRule={entry.rule} startOpen workspace onSavingChange={setSaving} onPriceConfirmed={onConfirmed}/>
 :<><WorkflowHeading title="Select a facility"/>{error?<><p role="alert">Facilities could not be loaded.</p><WorkflowPrimary onClick={()=>setRetry(value=>value+1)}>Retry</WorkflowPrimary></>:facilities===null?<p role="status">Loading facilities…</p>:facilities.length===0?<p>No facilities are available in your scope.</p>:<WorkflowGroup iconRows>{facilities.map(row=><WorkflowRow key={row.id} label={row.name} icon={Building2} onClick={()=>setFacilityId(row.id)}/>)}</WorkflowGroup>}</>;
 return <MobileDetailSheet isOpen onClose={close} title="Configure facility pricing" workflowActive workflowCloseDisabled={saving} onWorkflowClose={close} workflow={workflow}/>;
}
