import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Check,FileText,Clock,X} from 'lucide-react';
import {MobileDetailSheet} from '../../mobile/MobileDetailSheet';
import {WorkflowGroup,WorkflowHeading,WorkflowPrimary,WorkflowRow,WorkflowBack,WorkflowTextarea} from '../../modals/hospital/HospitalWorkflowLayout';
import {listPendingStandaloneEvidence,viewPendingStandaloneEvidence,decidePendingStandaloneEvidence} from '../../../services/pendingStandaloneEvidence';
import {demoPreviewEnabled} from '../../../lib/supabase';

export function PendingEvidenceApprovalsEntry({actorId}) {
  return actorId&&!demoPreviewEnabled?<PendingEvidenceQueue key={actorId} actorId={actorId}/>:null;
}
function PendingEvidenceQueue({actorId}){
  const [queue,setQueue]=useState({items:[],total:null,loading:true,page:0});
  const [open,setOpen]=useState(false),[selected,setSelected]=useState(null),[decision,setDecision]=useState(null),[note,setNote]=useState('');
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),[receipt,setReceipt]=useState(null);
  const flight=useRef(false),sequence=useRef(0);
  const load=useCallback(async(page=0)=>{
    const seq=++sequence.current;
    setQueue(previous=>({...previous,loading:true,error:false}));
    try{
      const result=await listPendingStandaloneEvidence(actorId,page);
      if(seq===sequence.current)setQueue(previous=>({...result,page,unavailable:(page?previous.unavailable||0:0)+(result.unavailable||0),items:page?[...previous.items,...result.items.filter(item=>!previous.items.some(prior=>prior.id===item.id))]:result.items,loading:false}));
    }catch{if(seq===sequence.current)setQueue({items:[],total:null,loading:false,error:true,page:0});}
  },[actorId]);
  useEffect(()=>{load();const refresh=()=>load();window.addEventListener('verificationEvidenceSubmitted',refresh);return()=>{sequence.current++;window.removeEventListener('verificationEvidenceSubmitted',refresh);};},[load]);
  const reset=()=>{if(flight.current)return;setSelected(null);setDecision(null);setReceipt(null);setNote('');setError('');};
  const close=()=>{if(flight.current)return;reset();setOpen(false);};
  const view=async()=>{
    if(flight.current||!selected)return;
    const tab=window.open('about:blank','_blank');
    if(!tab){setError('Allow pop-ups to view evidence.');return;}
    tab.opener=null;flight.current=true;setBusy(true);setError('');
    try{const url=await viewPendingStandaloneEvidence(actorId,selected);if(!tab.closed)tab.location.replace(url);}
    catch{tab.close();setError('Evidence could not be opened. Refresh and try again.');}
    finally{flight.current=false;setBusy(false);}
  };
  const confirm=async()=>{
    if(flight.current||!selected||!decision||((decision!=='accept')&&!note.trim()))return;
    flight.current=true;setBusy(true);setError('');
    try{const result=await decidePendingStandaloneEvidence(actorId,selected,decision,note);setReceipt(result);load();}
    catch{setError('Decision could not be confirmed. Refresh the queue before retrying.');setDecision(null);setSelected(null);load();}
    finally{flight.current=false;setBusy(false);}
  };
  const label=selected?.document_type?.replace(/_/g,' ')||'Verification document';
  const content=<section className="mx-auto max-w-xl space-y-3" data-pending-evidence>
    <WorkflowHeading title={receipt?'Review recorded':decision?'Confirm decision':selected?'Review evidence':'Verification evidence'} onBack={selected&&!busy?()=>decision?setDecision(null):reset():undefined}/>
    {!selected&&!receipt&&<>
      {queue.loading&&<p role="status" className="text-sm text-muted-foreground">Checking evidence.</p>}
      {queue.error?<><p role="alert" className="text-sm text-muted-foreground">Evidence could not be loaded.</p><WorkflowPrimary onClick={()=>load()}>Retry</WorkflowPrimary></>:!queue.loading&&!queue.items.length&&!queue.unavailable?<p className="text-sm text-muted-foreground">No evidence awaiting review.</p>:<WorkflowGroup iconRows family="navigation">{queue.items.map(row=><WorkflowRow key={row.id} icon={FileText} label={row.original_name||'Verification document'} detail={row.facility?.name||row.organization.name} onClick={()=>{setSelected(row);setError('');}}/>)}</WorkflowGroup>}
      {queue.unavailable>0&&<p role="alert" className="text-sm text-muted-foreground">Some documents can’t be reviewed until we confirm who they belong to.</p>}
      {queue.hasMore&&<WorkflowBack onClick={()=>load(queue.page+1)} disabled={queue.loading}>Load more</WorkflowBack>}
    </>}
    {selected&&!receipt&&<>
      <WorkflowGroup iconRows family="record"><WorkflowRow icon={FileText} label={label} detail={selected.original_name}/><WorkflowRow icon={Clock} label={selected.facility_id?'Facility':'Organization'} detail={selected.facility?.name||selected.organization.name} valueOnRight/></WorkflowGroup>
      {!decision?<><WorkflowPrimary disabled={busy} onClick={view}>Open document</WorkflowPrimary><WorkflowGroup iconRows family="action"><WorkflowRow icon={Check} label="Accept evidence" onClick={()=>setDecision('accept')}/><WorkflowRow icon={FileText} label="Request changes" onClick={()=>setDecision('request_changes')}/><WorkflowRow icon={X} label="Reject evidence" onClick={()=>setDecision('reject')}/></WorkflowGroup></>:<>
        <p className="text-sm text-muted-foreground">{decision==='accept'?'Accept this evidence?':decision==='reject'?'Reject this evidence?':'Request updated evidence?'} Organization and facility verification status remain unchanged.</p>
        {decision!=='accept'&&<WorkflowTextarea label="Review note" value={note} onChange={event=>setNote(event.target.value)} maxLength={1000}/>}
        <WorkflowPrimary disabled={busy||(decision!=='accept'&&!note.trim())} onClick={confirm}>{busy?'Recording.':'Confirm '+(decision==='request_changes'?'request':decision==='accept'?'acceptance':'rejection')}</WorkflowPrimary>
      </>}
    </>}
    {receipt&&<><p role="status" className="text-center text-sm font-medium">Evidence {receipt.status.replace(/_/g,' ')}.</p><WorkflowPrimary onClick={reset}>Done</WorkflowPrimary></>}
    {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  </section>;
  return <><WorkflowGroup family="navigation" iconRows><WorkflowRow icon={FileText} tone="warning" label="Verification evidence" detail={queue.total===null?(queue.error?'Unavailable':'Checking'):String(queue.total)} valueOnRight onClick={()=>{setOpen(true);load();}}/></WorkflowGroup>
    <MobileDetailSheet isOpen={open} onClose={close} title="Verification evidence" workflowActive workflow={content} onWorkflowClose={close}/>
  </>;
}
