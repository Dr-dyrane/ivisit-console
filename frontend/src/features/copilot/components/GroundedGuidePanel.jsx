import React, {useState} from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Search, MoreHorizontal } from 'lucide-react';
import { WorkflowGroup, WorkflowRow, WorkflowPrimary, WorkflowProgress } from '../../../components/modals/hospital/HospitalWorkflowLayout';
import {TapButton} from '../../../components/mobile/canon/Tap';
import {bedIdentity,facilityIdentity,fleetIdentity} from '../../../constants/recordIdentity';
import { navigationIdentity } from '../../../config/navigationIdentity';
import { getCopilotCommand } from '../registry/copilotCommandRegistry';
import {HospitalCreateSheet} from '../../../components/pages/hospitals/HospitalCreateSheet';
import {SupportSubmissionPanel} from './SupportSubmissionPanel';
import {canSubmitSupportRequest} from '../../../services/support-tickets/submission';
import { findGuideTopics } from '../groundedGuide';

export const GroundedGuidePanel = ({topics=[],pathname,onOpenWorkflow,profile,onBusy,onOpenExistingHospital,canCreateHospital=false}) => {
  const [creating,setCreating]=useState(false);
  const [question,setQuestion]=useState('');
  const [matches,setMatches]=useState(null);
  const [selectedId,setSelectedId]=useState(null);
  const [step,setStep]=useState(0);
  const [opening,setOpening]=useState(false);
  const [error,setError]=useState(false);
  const [submitted,setSubmitted]=useState(false);
  const [showAll,setShowAll]=useState(false);
  const selected=topics.find(topic=>topic.id===selectedId);
  const priority=['add-hospital','requests','map','support','settings'];
  const rank=entry=>getCopilotCommand(entry.commandId)?.destination?.split('?')[0]===pathname?-10:priority.includes(entry.id)?priority.indexOf(entry.id):10;
  const suggestions=[...topics].sort((a,b)=>rank(a)-rank(b));
  const choose=entry=>{setSelectedId(entry.id);setStep(0);setError(false);};
  const ask=event=>{
    event.preventDefault();
    const found=findGuideTopics(question,topics);
    setMatches(found.map(entry=>entry.id));setSubmitted(true);setQuestion('');
    if(found.length===1){
      choose(found[0]);
      const directHospital=/^(?:(?:i (?:want|need) to|please) +)?(?:add|register|claim)(?: +a| +an| +new)? +hospital[.!]?$/i.test(question.trim());
      if(found[0].id==='add-hospital'&&canCreateHospital&&directHospital)setCreating(true);
    }
  };
  const open=async()=>{
    if(opening||!selected)return;
    setOpening(true);setError(false);
    try {if(!await onOpenWorkflow(selected.id))setError(true);} catch {setError(true);} finally {setOpening(false);}
  };
  if(creating&&selected?.id==="add-hospital"&&canCreateHospital)return <HospitalCreateSheet embedded profile={profile} onClose={()=>setCreating(false)} onBusy={onBusy} onOpenExisting={onOpenExistingHospital} onOpenFacilities={open}/>;
  if(creating&&selected?.id==="support"&&canSubmitSupportRequest(profile))return <SupportSubmissionPanel profile={profile} onCancel={()=>setCreating(false)} onOpenSupport={open} onBusy={onBusy}/>;
  if(selected){
    const current=selected.steps[step],last=step===selected.steps.length-1;
    return <section aria-label="Workflow guide" className="space-y-3">
      <TapButton className="min-h-[44px] flex items-center gap-1 text-sm text-muted-foreground px-1" onClick={()=>{setSelectedId(null);setMatches(null);setSubmitted(false);setShowAll(false);}}><ChevronLeft size={18}/>Ask another question</TapButton>
      <div className="surface-card rounded-card p-5 space-y-5">
        <p className="text-xs font-semibold text-muted-foreground">{selected.title}</p>
        <WorkflowProgress step={step+1} total={selected.steps.length}/>
        <div aria-live="polite" className="space-y-2"><h3 className="text-xl font-semibold text-foreground">{current.title}</h3><p className="text-sm leading-relaxed text-muted-foreground">{current.body}</p></div>
        <div className="flex items-center justify-between gap-2">
          {step>0?<TapButton className="min-h-[44px] flex items-center gap-1 text-sm font-medium rounded-pill px-2" onClick={()=>setStep(step-1)}><ChevronLeft size={16}/>Back</TapButton>:<span/>}
          {!last&&<TapButton className="min-h-[44px] flex items-center gap-1 text-sm font-semibold rounded-pill px-2 text-foreground" onClick={()=>setStep(step+1)}>Continue<ChevronRight size={16}/></TapButton>}
        </div>
      </div>
      {error&&<p role="alert" className="text-sm text-destructive px-2">This workflow could not be opened. Try again.</p>}
      {selected.id==="add-hospital"&&canCreateHospital&&<WorkflowPrimary onClick={()=>setCreating(true)}>Start here<ArrowRight size={16} className="ml-2"/></WorkflowPrimary>}
      {selected.id==="support"&&canSubmitSupportRequest(profile)&&<WorkflowPrimary onClick={()=>setCreating(true)}>Create here<ArrowRight size={16} className="ml-2"/></WorkflowPrimary>}
      <WorkflowPrimary onClick={open} disabled={opening}>{opening?'Opening…':getCopilotCommand(selected.commandId)?.label}<ArrowRight size={16} className="ml-2" aria-hidden="true"/></WorkflowPrimary>
    </section>;
  }
  const visible=matches?.length?topics.filter(entry=>matches.includes(entry.id)):showAll?suggestions:suggestions.slice(0,3);
  const identity=entry=>({beds:bedIdentity('all'),pricing:facilityIdentity.price_range,fleet:fleetIdentity.unit}[entry.id]||navigationIdentity(getCopilotCommand(entry.commandId).destination.split('?')[0]));
  return <section aria-label="Ask Copilot" className="space-y-4">
    <div className="px-1 space-y-1"><h2 className="text-xl font-semibold text-foreground">What would you like to do?</h2><p className="text-sm text-muted-foreground">Find your next step in iVisit.</p></div>
    <form onSubmit={ask} className="surface-card rounded-card p-2 flex items-center gap-2">
      <label htmlFor="copilot-question" className="sr-only">Ask a question</label>
      <input id="copilot-question" value={question} onChange={event=>setQuestion(event.target.value)} maxLength={160} autoComplete="off" className="min-w-0 flex-1 min-h-[44px] bg-transparent px-2 text-sm focus-visible:bg-foreground/5 rounded-inner" placeholder="How do I…?"/>
      <button type="submit" disabled={!question.trim()} aria-label="Find guidance" className="shrink-0 rounded-pill min-w-[44px] h-11 flex items-center justify-center bg-foreground text-background disabled:opacity-40"><Search size={18}/></button>
    </form>
    {submitted&&<p role="status" className="px-1 text-sm text-muted-foreground">{matches?.length?'Choose the workflow you meant.':'No verified guide matched. Choose an available topic below.'}</p>}
    {visible.length>0?<><p className="px-1 text-xs font-semibold text-muted-foreground">{showAll||matches?.length?'Available guides':'Suggested guides'}</p><WorkflowGroup family="navigation" iconRows>{visible.map(entry=><WorkflowRow key={entry.id} label={entry.title} {...identity(entry)} onClick={()=>choose(entry)}/>)}</WorkflowGroup>{!matches?.length&&suggestions.length>3&&<WorkflowRow label={showAll?'Show fewer guides':'All guides'} icon={MoreHorizontal} tone='muted' onClick={()=>setShowAll(value=>!value)}/>}</>:<p className="surface-card rounded-card p-4 text-sm text-muted-foreground">There are no verified guides for your current role yet.</p>}
  </section>;
};
