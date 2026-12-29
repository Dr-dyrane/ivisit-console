import React,{useEffect,useRef,useState} from 'react';
import {ArrowRight,Check,ChevronLeft,Loader2} from 'lucide-react';
import {useQueryClient} from '@tanstack/react-query';
import {TapButton} from '../../../components/mobile/canon/Tap';
import {WorkflowGroup,WorkflowRow,WorkflowPrimary,WorkflowProgress} from '../../../components/modals/hospital/HospitalWorkflowLayout';
import {requestIdentity,fleetIdentity} from '../../../constants/recordIdentity';
import {canOfferIviDispatch,listIviOfferRequests,prepareIviResponderOffer,confirmIviResponderOffer} from '../../../services/emergencyResponseService';

export const isDispatchDraftQuestion=q=>/^(?:(?:please|i (?:want|need) to) +)?(?:dispatch|assign|send) (?:an? |the )?(?:ambulance|responder|unit)[.!]?$/i.test(String(q||'').trim());

// An in-memory selection from the latest conversational queue, not a model ID.
export function matchingDispatchSelection(queue,selection){
 return Boolean(selection&&queue?.availability==='available'&&Array.isArray(queue.rows)&&
   Array.isArray(selection.refs)&&Number.isSafeInteger(queue.count)&&queue.count===selection.count&&
   queue.count>=1&&queue.rows.length===Math.min(4,queue.count)&&queue.rows.length===selection.refs.length&&
   new Set(selection.refs).size===selection.refs.length&&selection.refs.includes(selection.id)&&
   queue.rows.every((row,i)=>row?.id===selection.refs[i]));
}

export function IviDispatchPanel({profile,onCancel,onOpenRequests,onSettlement,onBusy,initialSelection}){
 const queryClient=useQueryClient();
 const [phase,setPhase]=useState('loading'),[queue,setQueue]=useState(null),[draft,setDraft]=useState(null),[receipt,setReceipt]=useState(null),[note,setNote]=useState(null);
 const alive=useRef(false),lock=useRef(false),generation=useRef(0);
 const scope=useRef(profile);scope.current=profile;
 const scopeKey=JSON.stringify([profile?.id,profile?.role,profile?.organization_id,profile?.is_active,[...(profile?.hospital_ids||[])].sort(),[...(profile?.organization_scope?.facilityIds||[])].sort()]);
 const currentScopeKey=useRef(scopeKey);currentScopeKey.current=scopeKey;
 const pendingSelection=useRef(initialSelection);
 const load=async(signal)=>{
   const key=scopeKey,version=++generation.current;
   setPhase('loading');setDraft(null);setNote(null);
   const isCurrent=()=>alive.current&&version===generation.current&&key===currentScopeKey.current&&!signal?.aborted&&canOfferIviDispatch(scope.current);
   try{
     const selection=pendingSelection.current;pendingSelection.current=null;
     if(!canOfferIviDispatch(profile))return;
     const result=await listIviOfferRequests(profile,signal);
     if(!isCurrent())return;
     setQueue(result);
     if(!selection||result?.availability==='denied'){setPhase('choose');return;}
     if(!matchingDispatchSelection(result,selection)){
       setPhase('choose');setNote('The queue changed. Choose from the updated requests. No offer was sent.');return;
     }
     setPhase('checking');
     const fresh=await prepareIviResponderOffer(profile,selection.id,{signal,isCurrent});
     if(!isCurrent())return;
     if(fresh?.availability==='no_match'){setPhase('choose');setNote('No eligible unit was found in the checked fleet. No offer was sent.');return;}
     if(fresh?.requestId!==selection.id||!fresh.ambulanceId)throw new Error('Invalid offer');
     setDraft(fresh);setPhase('review');
   }catch{if(isCurrent()){setPhase('retry');setNote('Could not verify the selected request. Check the queue again.');}}
 };
 useEffect(()=>{alive.current=true;const controller=new AbortController();void load(controller.signal);return()=>{alive.current=false;generation.current++;controller.abort();}; // eslint-disable-next-line react-hooks/exhaustive-deps
 },[scopeKey]);
 const prepare=async row=>{
   if(lock.current||phase!=='choose')return;
   lock.current=true;const version=++generation.current;const key=scopeKey;setPhase('checking');setNote(null);
   try{const isCurrent=()=>alive.current&&version===generation.current&&key===currentScopeKey.current;const result=await prepareIviResponderOffer(profile,row.id,{isCurrent});if(isCurrent()){if(result.availability==='no_match'){setPhase('choose');setNote('No eligible unit was found in the checked fleet. No offer was sent.');}else{setDraft(result);setPhase('review');}}}
   catch{if(alive.current&&version===generation.current){setPhase('choose');setNote('No ready offer could be prepared. Check the request and fleet status.');}}
   finally{lock.current=false;}
 };
 const confirm=async()=>{
   if(lock.current||phase!=='review'||!draft)return;
   lock.current=true;setPhase('sending');onBusy?.(true);
   const key=scopeKey,version=generation.current;
   const isCurrent=()=>alive.current&&version===generation.current&&key===currentScopeKey.current&&canOfferIviDispatch(scope.current);
   let result;
   try{result=await confirmIviResponderOffer(profile,draft,{isCurrent});}
   catch{result={outcome:'uncertain'};}
   try{await Promise.all([queryClient.invalidateQueries({queryKey:['emergency']}),queryClient.invalidateQueries({queryKey:['ambulances']})]);}catch{}
   if(isCurrent()){
     setDraft(null);setReceipt(result);
     if(result.outcome==='confirmed'){setPhase('confirmed');onSettlement?.('confirmed');}
     else if(result.outcome==='uncertain'){setPhase('uncertain');onSettlement?.('uncertain');}
     else{setPhase('retry');setNote('The request or ready ambulance changed. Check again before sending.');}
   }
   lock.current=false;
   onBusy?.(false);
 };
 if(!canOfferIviDispatch(profile))return <p role="alert">Dispatch preparation is unavailable for this role.</p>;
 const busy=['loading','checking','sending'].includes(phase);
 if(phase==='confirmed'||phase==='uncertain')return <section aria-label="Responder offer result" className="space-y-4">
   <div className="surface-card rounded-card p-5 space-y-3">{phase==='confirmed'?<><Check className="text-green-600" aria-hidden="true"/><h3 className="text-xl font-semibold">Responder offer sent</h3><p className="text-sm">{receipt.requestLabel} · {receipt.ambulanceLabel}</p><p className="text-sm text-muted-foreground">{receipt.assignmentStatus==='offered'?'Awaiting responder acceptance': 'Current assignment: '+receipt.assignmentStatus}</p></>:<><h3 className="text-xl font-semibold">Check the request</h3><p role="alert" className="text-sm text-muted-foreground">Offer could not be confirmed. Verify Requests before sending another.</p></>}</div>
   <WorkflowPrimary onClick={onOpenRequests}>Open Requests <ArrowRight size={16}/></WorkflowPrimary>
 </section>;
 return <section aria-label="Prepare responder offer" aria-busy={busy} className="space-y-4">
   <TapButton className="min-h-11 flex items-center gap-1 text-sm text-muted-foreground" disabled={phase==='sending'} onClick={onCancel}><ChevronLeft size={18}/>Cancel offer</TapButton>
   <div className="surface-card rounded-card p-5 space-y-4">
      <WorkflowProgress step={phase==='review'||phase==='sending'?2:1} total={2}/>
      <h3 className="text-xl font-semibold">{phase==='review'||phase==='sending'?'Review the offer':'Choose an ambulance request'}</h3>
      {phase==='loading'||phase==='checking'?<div role="status" className="flex gap-2 text-sm text-muted-foreground"><Loader2 size={16} className="animate-spin"/>{phase==='loading'?'Checking requests':'Checking payment, staffing and location'}</div>:null}
      {phase==='choose'&&queue?.availability==='denied'&&<p role="alert" className="text-sm">Your role cannot prepare responder offers.</p>}
      {phase==='choose'&&queue?.availability==='available'&&<>{queue.rows.length?<WorkflowGroup family="navigation" iconRows>{queue.rows.map(row=><WorkflowRow key={row.id} label={row.label} {...requestIdentity.details} detail="Payment confirmed" onClick={()=>prepare(row)}/>)}</WorkflowGroup>:<p className="text-sm text-muted-foreground">No paid, unassigned ambulance requests are ready for an offer.</p>}{queue.count>queue.rows.length&&<TapButton className="min-h-11 text-sm" onClick={onOpenRequests}>See all {queue.count} requests</TapButton>}</>}
      {draft&&<WorkflowGroup iconRows><WorkflowRow label={draft.requestLabel} {...requestIdentity.details} detail="Payment confirmed" summary/><WorkflowRow label={draft.ambulanceLabel} {...fleetIdentity.unit} detail={draft.type||'Ready ambulance'} summary/></WorkflowGroup>}
      {draft&&<p className="text-sm text-muted-foreground">A staffed unit is ready. Sending an offer does not mean the responder has accepted.</p>}
      {note&&<p role="status" className="text-sm text-muted-foreground">{note}</p>}
   </div>
   {phase==='review'||phase==='sending'?<><WorkflowPrimary disabled={busy} onClick={confirm}>{phase==='sending'?'Sending offer…':'Confirm and send offer'}</WorkflowPrimary><TapButton className="min-h-11 text-sm text-muted-foreground" disabled={busy} onClick={()=>{setDraft(null);setPhase('choose');}}>Choose another request</TapButton></>:null}
   {phase==='retry'&&<WorkflowPrimary onClick={()=>load()}>Check again</WorkflowPrimary>}
 </section>;
}
