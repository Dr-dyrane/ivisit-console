import React,{useEffect,useRef,useState} from 'react';
import {Check,ChevronLeft,ArrowRight,Ticket} from 'lucide-react';
import {WorkflowGroup,WorkflowRow,WorkflowPrimary,WorkflowProgress,WorkflowInput,WorkflowTextarea} from '../../../components/modals/hospital/HospitalWorkflowLayout';
import {TapButton} from '../../../components/mobile/canon/Tap';
import {SUPPORT_TICKET_CATEGORIES,SUPPORT_TICKET_PRIORITIES} from '../../../services/support-tickets/constants';
import {canSubmitSupportRequest} from '../../../services/support-tickets/submission';
import {useSupportTicketSubmission} from '../../../hooks/useSupportTicketSubmission';
import {SUPPORT_CATEGORY_IDENTITY,SUPPORT_PRIORITY_TONES} from '../../../components/pages/support/supportTicketsModel';

const empty={subject:'',message:'',category:'general',priority:'normal'};
const labels=['Subject','Message','Category','Priority'];
const title=value=>value.replace(/_/g,' ').replace(/\b\w/g,c=>c.toUpperCase());
export function SupportSubmissionPanel({profile,onCancel,onOpenSupport,onBusy,onSettlement}) {
  const [draft,setDraft]=useState(empty),[step,setStep]=useState(0),[phase,setPhase]=useState('draft'),[receipt,setReceipt]=useState(null);
  const [error,setError]=useState(null),[refreshFailed,setRefreshFailed]=useState(false);
  const lock=useRef(false),alive=useRef(false);
  const submit=useSupportTicketSubmission({profile,onConvergenceError:()=>setRefreshFailed(true)});
  useEffect(()=>{alive.current=true;return()=>{alive.current=false;onBusy?.(false);};},[onBusy]);
  const update=(key,value)=>setDraft(previous=>({...previous,[key]:value}));
  const confirm=async()=>{
    if(lock.current||step!==4||phase!=='draft'||!canSubmitSupportRequest(profile))return;
    lock.current=true;setPhase('sending');setError(null);onBusy?.(true);
    try{
      const row=await submit.mutateAsync(draft);
      if(alive.current){setDraft(empty);setReceipt(row.id);setPhase('success');onSettlement?.('confirmed');}
    }catch(error){
      if(alive.current){
        if(error?.code==='SUPPORT_NOT_SENT'){setError('Request was not sent. Check your access and try again.');setPhase('draft');}
        else {setDraft(empty);setPhase('uncertain');onSettlement?.('uncertain');}
      }
    }finally{lock.current=false;onBusy?.(false);}
  };
  const busy=phase==='sending';
  if(!canSubmitSupportRequest(profile))return <p role="alert">Support request access is unavailable.</p>;
  if(phase==='success'||phase==='uncertain')return <section aria-label="Support request result" className="space-y-4">
    <div className="surface-card rounded-card p-5 space-y-3">
      {phase==='success'?<><Check className="text-green-600" aria-hidden="true"/><h3 className="text-xl font-semibold">Request created</h3><p className="text-sm text-muted-foreground">Request {receipt?.slice(0,8)} · Open</p>{refreshFailed&&<p className="text-sm text-muted-foreground">Saved. The list may need a refresh.</p>}</>:<><Ticket aria-hidden="true"/><h3 className="text-xl font-semibold">Check your requests</h3><p role="alert" className="text-sm text-muted-foreground">Submission could not be confirmed. Check Support before creating another request.</p></>}
    </div><WorkflowPrimary onClick={onOpenSupport}>Open Support <ArrowRight size={16}/></WorkflowPrimary>
  </section>;
  return <section aria-label="Create support request" className="space-y-4" aria-busy={busy}>
    <TapButton className="flex items-center gap-1 min-h-[44px] text-sm text-muted-foreground" disabled={busy} onClick={()=>{setDraft(empty);onCancel();}}><ChevronLeft size={18}/>Cancel request</TapButton>
    <div className="surface-card rounded-card p-5 space-y-4">
      <WorkflowProgress step={step+1} total={5}/>
      <h3 className="text-xl font-semibold">{['What can we help with?','Tell us more','Choose a category','How urgent is it?','Review your request'][step]}</h3>
      {step===0&&<><WorkflowInput id="support-copilot-subject" label="Subject" value={draft.subject} maxLength={160} onChange={e=>update('subject',e.target.value)} focusOnEntry/></>}
      {step===1&&<><WorkflowTextarea id="support-copilot-message" label="Message" value={draft.message} maxLength={4000} onChange={e=>update('message',e.target.value)} rows={4} focusOnEntry/><p className="text-xs text-muted-foreground">Do not include patient, payment or credential details.</p></>}
      {(step===2||step===3)&&<WorkflowGroup family="filter">{(step===2?SUPPORT_TICKET_CATEGORIES:SUPPORT_TICKET_PRIORITIES).map(value=><WorkflowRow key={value} label={title(value)} {...(step===2?SUPPORT_CATEGORY_IDENTITY[value]:{tone:SUPPORT_PRIORITY_TONES[value]})} trailingValue={draft[step===2?'category':'priority']===value?'Selected':undefined} onClick={()=>{update(step===2?'category':'priority',value);setStep(step+1);}}/>)}</WorkflowGroup>}
      {step===4&&<><WorkflowGroup>{labels.map((label,index)=><WorkflowRow key={label} label={label} detail={index<2?draft[label.toLowerCase()]:title(draft[label.toLowerCase()])} disabled={busy} onClick={()=>setStep(index)}/>)}</WorkflowGroup><p className="text-xs text-muted-foreground">Nothing is sent until you confirm.</p></>}
      {error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
    {step<4&&<WorkflowPrimary disabled={step===0?!draft.subject.trim():step===1?!draft.message.trim():false} onClick={()=>setStep(step+1)}>Continue <ArrowRight size={16}/></WorkflowPrimary>}
    {step===4&&<WorkflowPrimary disabled={busy} onClick={confirm}>{busy?'Sending…':'Confirm and send'}</WorkflowPrimary>}
    {step>0&&<TapButton disabled={busy} onClick={()=>setStep(step-1)} className="min-h-[44px] text-sm text-muted-foreground">Back</TapButton>}
  </section>;
}
