import React,{useEffect,useRef,useState} from 'react';
import {WorkflowActions,WorkflowGroup,WorkflowPrimary,WorkflowRow} from '../../modals/hospital/HospitalWorkflowLayout';
import {WorkflowSheetHeader} from '../../mobile/canon/WorkflowSheetNavigation';
import {loadFacilityPricing,previewFacilityPriceRemoval,confirmFacilityPriceRemoval} from '../../../services/pricing/facilityPricing';
import {exactFacilityPrice} from './FacilityPriceEditor';
import {formatPricingAmountWithUnit} from './pricingPageModel';
import {rateIdentity} from '../../../constants/recordIdentity';

const tierLabel=key=>({ambulance:'Basic ambulance',ambulance_advanced:'Advanced ambulance',ambulance_critical:'Critical care ambulance'}[key] || key.replace(/_/g,' ').replace(/^./,c=>c.toUpperCase()));
export function FacilityPriceRemoval({hospitalId,price,onBack,onSavingChange,onConfirmed}){
 const [review,setReview]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[retry,setRetry]=useState(0);
 const saving=useRef(false);
 useEffect(()=>{
  let active=true;setReview(null);setError('');
  (async()=>{
   const snapshot=await loadFacilityPricing(hospitalId);
   const selected=exactFacilityPrice(snapshot,price);
   if(!selected)throw new Error('Price changed');
   const fallback=await previewFacilityPriceRemoval({hospitalId,selected});
   if(active)setReview({selected,fallback,facility:snapshot.facility.name});
  })().catch(()=>{if(active)setError('Removal is unavailable. The price may have changed or a safe fallback could not be verified.');});
  return()=>{active=false;};
 },[hospitalId,price,retry]);
 const confirm=async()=>{
  if(!review||saving.current)return;
  saving.current=true;setBusy(true);onSavingChange?.(true);
  try{
   await confirmFacilityPriceRemoval({hospitalId,selected:review.selected,fallback:review.fallback});
   onConfirmed?.({removed:true,id:review.selected.id});
  }catch{setReview(null);setError('Removal could not be confirmed. Review the latest price before trying again.');}
  finally{saving.current=false;setBusy(false);onSavingChange?.(false);}
 };
 return <>
  <WorkflowSheetHeader title="Remove price" onBack={onBack} backDisabled={busy}/>
  {!review&&!error&&<p role="status" className="text-sm text-muted-foreground">Checking the fallback price.</p>}
  {error&&<><p role="alert" className="text-sm text-muted-foreground">{error}</p><WorkflowPrimary onClick={()=>setRetry(v=>v+1)}>Review again</WorkflowPrimary></>}
  {review&&<>
   <WorkflowRow {...rateIdentity(review.selected)} label={review.selected.name} detail={review.facility} trailingValue={formatPricingAmountWithUnit(review.selected)}/>
   <p className="text-sm text-muted-foreground">New requests will use the prices below. Existing confirmed settlements remain unchanged.</p>
   <WorkflowGroup>{Object.entries(review.fallback).map(([key,q])=><WorkflowRow key={key} label={tierLabel(key)} detail={formatPricingAmountWithUnit({amount:q.amount,currency:q.currency,family:review.selected.family})} valueOnRight/>)}</WorkflowGroup>
   <WorkflowActions><WorkflowPrimary onClick={confirm} disabled={busy}>{busy?'Removing.':'Confirm removal'}</WorkflowPrimary></WorkflowActions>
  </>}
 </>;
}
