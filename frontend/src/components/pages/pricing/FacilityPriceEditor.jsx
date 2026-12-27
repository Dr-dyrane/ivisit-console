import React,{useEffect,useRef,useState} from 'react';
import {WorkflowActions,WorkflowGroup,WorkflowInput,WorkflowPrimary,WorkflowRow} from '../../modals/hospital/HospitalWorkflowLayout';
import {loadFacilityPricing,changeFacilityPrice,parseFacilityPriceInput} from '../../../services/pricing/facilityPricing';
import {formatPricingAmountWithUnit} from './pricingPageModel';
import {facilityIdentity,rateIdentity} from '../../../constants/recordIdentity';
import {WorkflowSheetHeader} from '../../mobile/canon/WorkflowSheetNavigation';

const labelAmount = row => row.amount == null ? 'Price not set' : formatPricingAmountWithUnit({...row,currency:'USD'});
const positiveRequired = row => row?.source==='unconfigured'||row?.family==='service'&&['ambulance','ambulance_advanced','ambulance_critical'].includes(row.type);

// The directory row is a projection, not the command input. Load the explicit
// facility's current records, match the exact record and refuse changed data.
export function exactFacilityPrice(snapshot,price){
 const row=snapshot?.rows.find(item=>item.id===price?.id&&item.family===(price.family||price._pricingType));
 return row?.source==='facility'&&row.hospitalId===(price.hospital_id||price.hospitalId)&&row.amount===Number(price.amount)&&row.updatedAt===(price.updated_at??null)?row:null;
}
export function availableNewPrices(snapshot){
 return [...(snapshot?.rows||[]).filter(row=>row.source==='fallback'),...(snapshot?.configurable||[])];
}

export function FacilityPriceEditor({hospitalId,price,onBack,onSavingChange,onConfirmed}){
 const [snapshot,setSnapshot]=useState(null);
 const [selected,setSelected]=useState(null);
 const [amount,setAmount]=useState('');
 const [state,setState]=useState('loading');
 const [notice,setNotice]=useState('');
 const [review,setReview]=useState(false);
 const [retry,setRetry]=useState(0);
 const inFlight=useRef(false);
 const choose=row=>{setSelected(row);setAmount(row.amount==null?'':String(row.snapshotAmount??row.amount));setReview(false);};
 useEffect(()=>{
  let active=true;
  setState('loading');setNotice('');setSnapshot(null);setSelected(null);setReview(false);
  loadFacilityPricing(hospitalId).then(loaded=>{
   if(!active)return;
   setSnapshot(loaded);
   if(price){const exact=exactFacilityPrice(loaded,price);if(!exact){setState('error');setNotice('This price changed. Go back and refresh pricing.');return;}choose(exact);}
   setState('ready');
  }).catch(()=>{if(active){setState('error');setNotice('Prices could not load. Try again.');}});
  return()=>{active=false;};
 },[hospitalId,price,retry]);
 const parsed=parseFacilityPriceInput(amount);
 const invalid=parsed===null||(positiveRequired(selected)&&parsed<=0);
 const save=async()=>{
  if(inFlight.current||!review||!selected||invalid)return;
  inFlight.current=true;onSavingChange?.(true);setState('saving');
  try{
   const verified=await changeFacilityPrice({hospitalId,selected,amount});
   const row=verified.rows.find(item=>item.family===selected.family&&item.type===selected.type);
   if(!row||row.source!=='facility'||row.amount!==parsed)throw new Error('Unconfirmed');
   setSnapshot(verified);setState('ready');setReview(false);onConfirmed?.(row);
  }catch{setState('error');setNotice('The change could not be confirmed. Refresh prices before trying again.');}
  finally{inFlight.current=false;onSavingChange?.(false);}
 };
 const back=review?()=>setReview(false):selected&&!price?()=>setSelected(null):onBack;
 const title=review?'Review price':selected?(price?'Edit price':'Add price'):'Select a price';
 return <>
  <WorkflowSheetHeader title={title} onBack={back} backDisabled={state==='saving'}/>
  {state==='loading'&&<p role="status">Loading prices…</p>}
  {state==='error'&&<><p role="alert" className="text-sm text-muted-foreground">{notice}</p><WorkflowPrimary onClick={()=>setRetry(value=>value+1)}>Reload prices</WorkflowPrimary></>}
  {state==='ready'&&!selected&&<>
   <p className="text-sm text-muted-foreground">{snapshot.facility.name}</p>
   <WorkflowGroup family="record" iconRows>{availableNewPrices(snapshot).map(row=><WorkflowRow key={row.family+':'+row.type} {...rateIdentity(row)} label={row.name} detail={labelAmount(row)} valueOnRight onClick={()=>choose(row)}/>)}</WorkflowGroup>
   {!availableNewPrices(snapshot).length&&<p className="text-sm text-muted-foreground">All available services and beds have a price.</p>}
  </>}
  {selected&&['ready','saving'].includes(state)&&<>
   <WorkflowRow {...rateIdentity(selected)} label={selected.name} detail={snapshot.facility.name} trailingValue={labelAmount(selected)}/>
   {review?<WorkflowRow {...facilityIdentity.price_range} label="New price" detail={labelAmount({...selected,amount:parsed})} valueOnRight/>:<WorkflowInput focusOnEntry label={selected.family==='room'?'Price per night (USD)':'Price (USD)'} value={amount} inputMode="decimal" onChange={event=>setAmount(event.target.value)} disabled={state==='saving'}/>}
   {review&&<p className="text-sm text-muted-foreground">Applies to {snapshot.facility.name} only.</p>}
   <WorkflowActions><WorkflowPrimary disabled={invalid||state==='saving'} onClick={review?save:()=>setReview(true)}>{state==='saving'?'Saving…':review?'Save changes':'Continue'}</WorkflowPrimary></WorkflowActions>
  </>}
 </>;
}
