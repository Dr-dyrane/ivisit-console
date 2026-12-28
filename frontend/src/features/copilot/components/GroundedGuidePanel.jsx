import React, {useState} from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, Search } from 'lucide-react';
import { WorkflowGroup, WorkflowRow, WorkflowPrimary } from '../../../components/modals/hospital/HospitalWorkflowLayout';
import { navigationIdentity } from '../../../config/navigationIdentity';
import { getCopilotCommand } from '../registry/copilotCommandRegistry';
import { findGuideTopics } from '../groundedGuide';

export const GroundedGuidePanel = ({topics=[],pathname,onOpenWorkflow}) => {
  const [question,setQuestion]=useState('');
  const [matches,setMatches]=useState(null);
  const [selectedId,setSelectedId]=useState(null);
  const [step,setStep]=useState(0);
  const [opening,setOpening]=useState(false);
  const [error,setError]=useState(false);
  const [submitted,setSubmitted]=useState(false);
  const selected=topics.find(topic=>topic.id===selectedId);
  const suggestions=[...topics].sort((a,b)=>Number(getCopilotCommand(b.commandId)?.destination?.split('?')[0]===pathname)-Number(getCopilotCommand(a.commandId)?.destination?.split('?')[0]===pathname));
  const choose=entry=>{setSelectedId(entry.id);setStep(0);setError(false);};
  const ask=event=>{
    event.preventDefault();
    const found=findGuideTopics(question,topics);
    setMatches(found.map(entry=>entry.id));setSubmitted(true);setQuestion('');
    if(found.length===1) choose(found[0]);
  };
  const open=async()=>{
    if(opening||!selected)return;
    setOpening(true);setError(false);
    try {if(!await onOpenWorkflow(selected.id))setError(true);} catch {setError(true);} finally {setOpening(false);}
  };
  if(selected){
    const current=selected.steps[step],last=step===selected.steps.length-1;
    return <section aria-label="Workflow guide" className="space-y-3">
      <button type="button" className="min-h-[44px] flex items-center gap-1 text-sm text-muted-foreground px-1" onClick={()=>{setSelectedId(null);setMatches(null);setSubmitted(false);}}><ChevronLeft size={18}/>Ask another question</button>
      <div className="surface-card rounded-card p-5 space-y-5">
        <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground"><span>{selected.title}</span><span>Step {step+1} of {selected.steps.length}</span></div>
        <progress aria-label="Guide progress" value={step+1} max={selected.steps.length} className="h-1 w-full accent-primary"/>
        <div aria-live="polite" className="space-y-2"><h3 className="text-xl font-semibold text-foreground">{current.title}</h3><p className="text-sm leading-relaxed text-muted-foreground">{current.body}</p></div>
        <div className="flex items-center justify-between gap-2">
          {step>0?<button type="button" className="min-h-[44px] flex items-center gap-1 text-sm font-medium" onClick={()=>setStep(step-1)}><ChevronLeft size={16}/>Back</button>:<span/>}
          {!last&&<button type="button" className="min-h-[44px] flex items-center gap-1 text-sm font-semibold text-primary" onClick={()=>setStep(step+1)}>Continue<ChevronRight size={16}/></button>}
        </div>
      </div>
      {error&&<p role="alert" className="text-sm text-destructive px-2">This workflow could not be opened. Try again.</p>}
      <WorkflowPrimary onClick={open} disabled={opening}>{opening?'Opening…':getCopilotCommand(selected.commandId)?.label}<ArrowRight size={16} className="ml-2" aria-hidden="true"/></WorkflowPrimary>
    </section>;
  }
  const visible=matches?.length?topics.filter(entry=>matches.includes(entry.id)):suggestions;
  return <section aria-label="Ask Copilot" className="space-y-4">
    <div className="px-1 space-y-1"><h2 className="text-xl font-semibold text-foreground">What would you like to do?</h2><p className="text-sm text-muted-foreground">Find your next step in iVisit.</p></div>
    <form onSubmit={ask} className="surface-card rounded-card p-2 flex items-center gap-2">
      <label htmlFor="copilot-question" className="sr-only">Ask a question</label>
      <input id="copilot-question" value={question} onChange={event=>setQuestion(event.target.value)} maxLength={160} autoComplete="off" className="min-w-0 flex-1 min-h-[44px] bg-transparent px-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-inner" placeholder="How do I…?"/>
      <button type="submit" disabled={!question.trim()} aria-label="Find guidance" className="shrink-0 rounded-pill min-w-[44px] h-11 flex items-center justify-center bg-foreground text-background disabled:opacity-40"><Search size={18}/></button>
    </form>
    {submitted&&<p role="status" className="px-1 text-sm text-muted-foreground">{matches?.length?'Choose the workflow you meant.':'No verified guide matched. Choose an available topic below.'}</p>}
    {visible.length>0?<><p className="px-1 text-xs font-semibold text-muted-foreground">Available guides</p><WorkflowGroup family="navigation" iconRows>{visible.map(entry=><WorkflowRow key={entry.id} label={entry.title} {...navigationIdentity(getCopilotCommand(entry.commandId).destination.split('?')[0])} onClick={()=>choose(entry)}/>)}</WorkflowGroup></>:<p className="surface-card rounded-card p-4 text-sm text-muted-foreground">There are no verified guides for your current role yet.</p>}
  </section>;
};
