import { bedFactIdentity } from '../../../constants/recordIdentity';
import React,{useEffect,useRef,useState} from 'react';
import { ChevronLeft } from 'lucide-react';
import { Button } from '../../ui/button';
import { useWorkflowSheetNavigation } from '../../mobile/canon/WorkflowSheetNavigation';
import { ConfirmedActionCard } from '../../console/ConfirmedActionCard';
import { WorkflowActions,WorkflowHeading,WorkflowInput,WorkflowPrimary,WorkflowRow } from './HospitalWorkflowLayout';
import {loadERWait,parseERWait,validateERWaitChange,changeERWait,checkERWait} from '../../../services/hospitals/erWait';

export function HospitalERWaitFlow({hospital,onClose,onConfirmed,onLockChange}){
  const sheet=useWorkflowSheetNavigation();
  const [state,setState]=useState('loading'),[snapshot,setSnapshot]=useState(null),[draft,setDraft]=useState(''),[receipt,setReceipt]=useState(null),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false);
  const running=useRef(false),live=useRef(true),lock=useRef(onLockChange);lock.current=onLockChange;
  const load=async()=>{setState('loading');setNotice('');try{const current=await loadERWait(hospital.id);if(!live.current)return;setSnapshot(current);setDraft(current.minutes==null?'':String(current.minutes));setState('change');}catch(e){if(live.current){setState('error');setNotice(e.message||'The wait time could not be verified.');}}};
  useEffect(()=>{live.current=true;load();return()=>{live.current=false;};/* eslint-disable-next-line react-hooks/exhaustive-deps */},[hospital.id]);
  useEffect(()=>{lock.current?.(busy||state==='uncertain');return()=>lock.current?.(false);},[busy,state]);
  const problem=validateERWaitChange(snapshot,draft);
  const back=()=>{if(!busy){if(state==='review')setState('change');else onClose();}};
  const run=async(checkOnly=false)=>{if(running.current)return;running.current=true;setBusy(true);setNotice('');try{const outcome=await(checkOnly?checkERWait:changeERWait)({snapshot,next:draft});if(!live.current)return;if(outcome.confirmed){setReceipt(outcome.latest);setState('result');onConfirmed?.(outcome.latest);}else{setState('uncertain');setNotice('The reported wait did not match your change.');}}catch(e){if(live.current){setNotice(e.message||'The change could not be confirmed.');setState(!checkOnly&&['invalid_wait','stale_wait','facility_denied','facility_required'].includes(e.code)?'error':'uncertain');}}finally{running.current=false;if(live.current)setBusy(false);}};
  return <section className="space-y-3" data-er-wait-flow>
    {!sheet&&state!=='result'&&state!=='uncertain'&&<Button type="button" variant="ghost" onClick={back} disabled={busy} aria-label="Back to previous step" className="h-11 gap-1 rounded-button px-2 text-muted-foreground"><ChevronLeft className="h-4 w-4"/>Back</Button>}
    <WorkflowHeading compact={!["loading","error"].includes(state)} onBack={['result','uncertain'].includes(state)?null:back} backDisabled={busy} closeDisabled={busy||state==='uncertain'} title={state==='result'?'ER wait updated':state==='review'?'Review ER wait':state==='uncertain'?'Check ER wait':'Update ER wait'} subtitle={hospital.name}/>
    {state==='loading'&&<p role="status" className="text-sm text-muted-foreground">Checking current report…</p>}
    {state==='error'&&<><p role="alert" className="text-sm text-muted-foreground">{notice}</p><WorkflowActions><WorkflowPrimary onClick={load}>Reload report</WorkflowPrimary></WorkflowActions></>}
    {['change','review'].includes(state)&&snapshot&&<>
      <WorkflowRow {...bedFactIdentity.wait} label="Current wait" detail={snapshot.minutes==null?'Not reported':`${snapshot.minutes} min`}/>
      <WorkflowInput focusOnEntry={state==="change"} label="New wait (minutes)" id="new-er-wait" inputMode="numeric" value={draft} onChange={e=>setDraft(e.target.value)} disabled={busy}/>
      <p className="text-xs text-muted-foreground">Update only the reported ER wait time. Bed counts and fleet remain unchanged.</p>
      {problem&&draft!==String(snapshot.minutes)&&<p role="alert" className="text-sm text-muted-foreground">{problem}</p>}
      <WorkflowActions><WorkflowPrimary disabled={busy||!!problem||parseERWait(draft)==null} onClick={()=>state==='review'?run():setState('review')}>{busy?'Saving…':state==='review'?'Confirm wait time':'Review'}</WorkflowPrimary></WorkflowActions>
    </>}
    {state==='uncertain'&&<><p role="alert" className="text-sm text-muted-foreground">{notice} Check the report before submitting another change.</p><WorkflowActions><WorkflowPrimary disabled={busy} onClick={()=>run(true)}>{busy?'Checking…':'Check current wait'}</WorkflowPrimary><Button type="button" variant="ghost" className="min-h-11 w-full" disabled={busy} onClick={onClose}>Close without another save</Button></WorkflowActions></>}
    {state==='result'&&receipt&&<><ConfirmedActionCard title="ER wait confirmed" detail={`${receipt.minutes} min`}/><WorkflowActions><WorkflowPrimary onClick={onClose}>Done</WorkflowPrimary></WorkflowActions></>}
  </section>;
}
