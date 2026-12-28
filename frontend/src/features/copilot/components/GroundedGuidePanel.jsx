import React, {useState} from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import { WorkflowGroup, WorkflowRow, WorkflowPrimary, WorkflowProgress } from '../../../components/modals/hospital/HospitalWorkflowLayout';
import {TapButton} from '../../../components/mobile/canon/Tap';
import {bedIdentity,facilityIdentity,fleetIdentity} from '../../../constants/recordIdentity';
import { navigationIdentity } from '../../../config/navigationIdentity';
import { getCopilotCommand } from '../registry/copilotCommandRegistry';
import {HospitalCreateSheet} from '../../../components/pages/hospitals/HospitalCreateSheet';
import {SupportSubmissionPanel} from './SupportSubmissionPanel';
import {canSubmitSupportRequest} from '../../../services/support-tickets/submission';
import {CopilotComposer} from './CopilotComposer';
import { findGuideTopics } from '../groundedGuide';

export const GroundedGuidePanel = ({topics=[],pathname,onOpenWorkflow,profile,onBusy,onOpenExistingHospital,canCreateHospital=false,initialQuestion=''}) => {
  const direct=(question,entry)=>entry?.id==='add-hospital'&&canCreateHospital&&/^(?:(?:i (?:want|need) to|please) +)?(?:add|register|claim)(?: +a| +an| +new)? +hospital[.!]?$/i.test(question.trim())||entry?.id==='support'&&canSubmitSupportRequest(profile)&&/^(?:(?:i (?:want|need) to|please) +)?(?:create|submit|open|raise)(?: +a| +an| +new)? +support (?:request|ticket)[.!]?$/i.test(question.trim());
  const firstMatches=initialQuestion?findGuideTopics(initialQuestion,topics):null;
  const firstSelected=firstMatches?.length===1?firstMatches[0]:null;
  const [creating,setCreating]=useState(()=>Boolean(initialQuestion&&direct(initialQuestion,firstSelected)));
  const [matches,setMatches]=useState(()=>firstMatches?.map(entry=>entry.id)||null);
  const [selectedId,setSelectedId]=useState(()=>firstSelected?.id||null);
  const [step,setStep]=useState(0);
  const [opening,setOpening]=useState(false);
  const [error,setError]=useState(false);
  const [submitted,setSubmitted]=useState(Boolean(initialQuestion));
  const [showAll,setShowAll]=useState(false);
  const selected=topics.find(topic=>topic.id===selectedId);
  const priority=['add-hospital','requests','map','support','settings'];
  const rank=entry=>getCopilotCommand(entry.commandId)?.destination?.split('?')[0]===pathname?-10:priority.includes(entry.id)?priority.indexOf(entry.id):10;
  const suggestions=[...topics].sort((a,b)=>rank(a)-rank(b));
  const choose=entry=>{setSelectedId(entry.id);setStep(0);setError(false);};
  const ask=question=>{
    const found=findGuideTopics(question,topics);
    setMatches(found.map(entry=>entry.id));setSubmitted(true);
    if(found.length===1){choose(found[0]);if(direct(question,found[0]))setCreating(true);}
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
    <CopilotComposer onAsk={ask}/>
    {submitted&&<p role="status" className="px-1 text-sm text-muted-foreground">{matches?.length?'Choose the workflow you meant.':'No verified guide matched. Choose an available topic below.'}</p>}
    {visible.length>0?<><p className="px-1 text-xs font-semibold text-muted-foreground">{showAll||matches?.length?'Available guides':'Suggested guides'}</p><WorkflowGroup family="navigation" iconRows>{visible.map(entry=><WorkflowRow key={entry.id} label={entry.title} {...identity(entry)} onClick={()=>choose(entry)}/>)}</WorkflowGroup>{!matches?.length&&suggestions.length>3&&<WorkflowRow label={showAll?'Show fewer guides':'All guides'} icon={MoreHorizontal} tone='muted' onClick={()=>setShowAll(value=>!value)}/>}</>:<p className="surface-card rounded-card p-4 text-sm text-muted-foreground">There are no verified guides for your current role yet.</p>}
  </section>;
};
