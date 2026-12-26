import { bedFactIdentity } from '../../../constants/recordIdentity';
import React,{useEffect,useRef,useState} from 'react';
import {ChevronLeft} from 'lucide-react';
import {Button} from '../../ui/button';
import { useWorkflowSheetNavigation } from '../../mobile/canon/WorkflowSheetNavigation';
import {ConfirmedActionCard} from '../../console/ConfirmedActionCard';
import {changeBedCapacity,checkBedCapacity,loadBedCapacity,validateCapacityChange,parseCapacity} from '../../../services/hospitals/bedCapacity';
import {WorkflowActions,WorkflowHeading,WorkflowRow,WorkflowNumberStepper,WorkflowPrimary,WorkflowBack,WorkflowProgress} from './HospitalWorkflowLayout';

const display = value => value===null || value===undefined ? 'Not reported' : String(value);

export function HospitalBedCapacityFlow({hospital,onClose,onConfirmed,onLockChange}) {
  const sheet=useWorkflowSheetNavigation();
  const [state,setState] = useState('loading');
  const [snapshot,setSnapshot] = useState(null);
  const [draft,setDraft] = useState('');
  const [latest,setLatest] = useState(null);
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const [confirmedInventory,setConfirmedInventory]=useState(false);
  const mounted=useRef(true);
  const pending=useRef(false);
  const hospitalId=hospital?.id;
  const load=async()=>{
    setState('loading');setMessage('');
    try {
      const current=await loadBedCapacity(hospitalId);
      if(!mounted.current)return;
      setSnapshot(current);setConfirmedInventory(false);setDraft(display(current.total)==='Not reported'?'':String(current.total));setState('change');
    } catch(error) {if(mounted.current){setMessage(error.message);setState('load-error');}}
  };
  useEffect(()=>{mounted.current=true;load();return()=>{mounted.current=false;};/* eslint-disable-next-line react-hooks/exhaustive-deps */},[hospitalId]);
  const lockRef=useRef(onLockChange);lockRef.current=onLockChange;
  useEffect(()=>{lockRef.current?.(busy || state==='uncertain');return()=>lockRef.current?.(false);},[busy,state]);
  const problem=validateCapacityChange(snapshot,draft);
  const reducing=!!snapshot&&parseCapacity(draft)!==null&&parseCapacity(draft)<snapshot.total;
  const editDraft=e=>{setDraft(e.target.value);setConfirmedInventory(false);};
  const back=()=>state==='review'?setState('change'):onClose?.();
  const run=async (checkOnly=false)=>{
    if(pending.current)return;
    pending.current=true;setBusy(true);setMessage('');
    try {
      const receipt=await (checkOnly?checkBedCapacity:changeBedCapacity)({snapshot,next:draft,...(reducing?{confirmedInventory}: {})});
      if(!mounted.current)return;
      setLatest(receipt.latest);
      if(receipt.confirmed){setState('result');onConfirmed?.(receipt.latest);}
      else {setState('uncertain');setMessage('The latest capacity does not match the requested total. No further write was sent.');}
    }catch(error){
      if(!mounted.current)return;
      if(!checkOnly && ['stale_capacity','invalid_capacity','facility_denied','facility_required'].includes(error.code)) {setState('stale');setMessage(error.message);}
      else {setState('uncertain');setMessage(error.message || 'The save could not be confirmed.');}
    }finally{pending.current=false;if(mounted.current)setBusy(false);}
  };
  const detail=state==='review'?'Review capacity change':state==='result'?'Capacity saved':state==='uncertain'?'Check capacity':'Configure total beds';
  return <section data-bed-capacity-flow className="flex min-w-0 flex-col gap-3">
    {!sheet&&state!=='result' && state!=='uncertain' && <Button type="button" variant="ghost" onClick={back} disabled={busy} aria-label="Back to previous step" className="h-11 self-start gap-1 rounded-button px-2 text-muted-foreground"><ChevronLeft className="h-4 w-4"/>Back</Button>}
    <WorkflowHeading compact={!["loading","load-error","stale"].includes(state)} onBack={['result','uncertain'].includes(state)?null:back} backDisabled={busy} closeDisabled={busy||state==='uncertain'} title={detail} subtitle={hospital?.name}/>
    {state==='loading' && <p role="status" className="text-sm text-muted-foreground">Checking current capacity…</p>}
    {['load-error','stale'].includes(state) && <>
      <p role="alert" className="rounded-inner bg-amber-500/10 p-3 text-sm">{message}</p>
      <WorkflowActions><WorkflowPrimary onClick={load}>Reload capacity</WorkflowPrimary>
      <WorkflowBack onClick={onClose}>Close</WorkflowBack></WorkflowActions>
    </>}
    {state==='change' && snapshot && <>
      <WorkflowProgress step={1} total={2} label="Capacity · 1 of 2"/>
      <WorkflowRow {...bedFactIdentity.total} label="Current total" valueOnRight detail={display(snapshot.total)}/>
      <WorkflowRow {...bedFactIdentity.available} label="Reported available" valueOnRight detail={display(snapshot.available)}/>
      <WorkflowNumberStepper focusOnEntry label="New total beds" id="new-total-beds" inputMode="numeric" value={draft} onChange={editDraft} aria-describedby="capacity-guidance"/>
      <p id="capacity-guidance" className="text-xs text-muted-foreground">Adding capacity does not mark those beds available. Availability is reported separately. Only remove capacity that is not occupied or committed to a patient.</p>
      {problem && draft!==String(snapshot.total) && <p role="alert" className="text-sm text-muted-foreground">{problem}</p>}
      <WorkflowActions>
        <WorkflowPrimary disabled={!!problem} onClick={()=>setState('review')}>Review</WorkflowPrimary>
        
      </WorkflowActions>
    </>}
    {state==='review' && snapshot && <>
      <WorkflowProgress step={2} total={2} label="Capacity · 2 of 2"/>
      <WorkflowRow {...bedFactIdentity.total} label="Current total" valueOnRight detail={display(snapshot.total)}/>
      <WorkflowNumberStepper label="New total beds" id="new-total-beds" inputMode="numeric" value={draft} onChange={editDraft} disabled={busy}/>
      <p className="text-xs text-muted-foreground">{snapshot.total} → {parseCapacity(draft) ?? '—'}</p>
      <WorkflowRow {...bedFactIdentity.available} label="Reported available" valueOnRight detail={`${snapshot.available} at review`}/>
      <p className="text-xs text-muted-foreground">Only total capacity changes. Existing reservations and availability are not edited. The counts will be checked again before saving.</p>
      {problem && <p role="alert" className="text-sm text-muted-foreground">{problem}</p>}
      {reducing && Number.isInteger(snapshot.activeCommitments) && <WorkflowRow {...bedFactIdentity.reservations} label="Active bed commitments" valueOnRight detail={String(snapshot.activeCommitments)}/> }
      {reducing && !problem && <label className="flex min-h-11 gap-3 rounded-inner bg-amber-500/10 p-3 text-sm"><input type="checkbox" checked={confirmedInventory} onChange={e=>setConfirmedInventory(e.target.checked)} disabled={busy} className="h-5 w-5 shrink-0 accent-current"/><span>I verified the removed beds are not occupied, reserved, or otherwise committed to a patient.</span></label>}
      <WorkflowActions>
        <WorkflowPrimary disabled={busy || !!problem || (reducing && !confirmedInventory)} onClick={()=>run()}>{busy?'Saving…':'Confirm capacity'}</WorkflowPrimary>
        
      </WorkflowActions>
    </>}
    {state==='uncertain' && <>
      <p role="alert" className="rounded-inner bg-amber-500/10 p-3 text-sm">{message} Check again without resubmitting.</p>
      <WorkflowRow {...bedFactIdentity.total} label="Requested total" valueOnRight detail={display(parseCapacity(draft))}/>
      {latest && <WorkflowRow {...bedFactIdentity.total} label="Latest reported total" valueOnRight detail={display(latest.total)}/>}
      <WorkflowActions><WorkflowPrimary disabled={busy} onClick={()=>run(true)}>{busy?'Checking…':'Check current capacity'}</WorkflowPrimary>
      <WorkflowBack disabled={busy} onClick={onClose}>Close without another save</WorkflowBack></WorkflowActions>
    </>}
    {state==='result' && latest && <>
      <ConfirmedActionCard title="New total confirmed." detail="Capacity updated successfully."/>
      <WorkflowRow {...bedFactIdentity.total} label="Total beds" valueOnRight detail={display(latest.total)}/>
      <WorkflowRow {...bedFactIdentity.available} label="Latest reported available" valueOnRight detail={display(latest.available)}/>
      <WorkflowActions><WorkflowPrimary onClick={onClose}>Done</WorkflowPrimary></WorkflowActions>
    </>}
  </section>;
}
