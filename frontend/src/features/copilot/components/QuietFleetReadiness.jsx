import React,{useLayoutEffect,useRef,useState} from 'react';
import {ArrowRight,ChevronLeft} from 'lucide-react';
import {DetailRailActions} from '../../../components/console/WorkspaceStage';
import {WorkflowPrimary,WorkflowBack} from '../../../components/modals/hospital/HospitalWorkflowLayout';
import {IviMark} from './IviMark';
import {CopilotComposer} from './CopilotComposer';

export {quietFleetFinding} from './quietReadOnlyFinding';

export function QuietFleetReadiness({proposal,finding,onClose,onAsk}){
  const [details,setDetails]=useState(false);
  const [askOpen,setAskOpen]=useState(false);
  const heading=useRef(null), viewButton=useRef(null), interacted=useRef(false);
  const openDetails=()=>{interacted.current=true;setDetails(true);};
  const back=()=>{interacted.current=true;setAskOpen(false);setDetails(false);};
  useLayoutEffect(()=>{
    if(!interacted.current)return;
    const node=heading.current;
    node?.closest('[data-workflow-scrollport],[data-ivi-conversation-body]')?.scrollTo({top:0,behavior:'instant'});
    if(details)node?.focus({preventScroll:true});
    else viewButton.current?.focus({preventScroll:true});
  },[details]);
  return <section aria-label={finding.eyebrow?finding.eyebrow+' guidance':'Fleet readiness guidance'} data-ivi-quiet-readiness={details?'details':'glance'} className="min-w-0">
    {details?<div className="space-y-4 px-1 py-2">
      <IviMark size={40}/>
      <div className="space-y-1">
        {!finding.eyebrow&&<p className="text-xs text-muted-foreground">Dispatch readiness</p>}
        <h3 ref={heading} tabIndex={-1} className="text-xl font-semibold break-words">{proposal.title}</h3>
      </div>
      <dl aria-label={finding.detailLabel||'Readiness evidence'} className="surface-card rounded-card p-3 space-y-3">
        {proposal.evidence.map(item=><div key={item.label} className="flex min-w-0 items-baseline justify-between gap-3 text-sm">
          <dt className="min-w-0 text-muted-foreground break-words">{item.label}</dt>
          <dd className={`min-w-0 max-w-[60%] break-words font-semibold text-right ${item.status==='ready'?'text-emerald-700 dark:text-emerald-300':item.status==='attention'?'text-amber-800 dark:text-amber-300':'text-foreground'}`}>{item.value}</dd>
        </div>)}
      </dl>
      {/* Keep the exact original domain guidance on deliberate disclosure.
          Fleet has its own approved wording; generic evidence-count boilerplate
          was already omitted from the previous mobile renderer. */}
      {finding.eyebrow&&!/^\d+ details? to review\.$/.test(proposal.summary)&&<p className="text-sm text-foreground break-words">{proposal.summary}</p>}
      <p className="text-xs text-muted-foreground">{proposal.guardrail}</p>
      {onAsk&&<div className="space-y-2">
        <button type="button" className="min-h-11 text-sm text-muted-foreground hover:text-foreground" aria-expanded={askOpen} onClick={()=>setAskOpen(value=>!value)}>Ask Ivi a question</button>
        {askOpen&&<CopilotComposer onAsk={onAsk}/>}
      </div>}
    </div>:<div className="ivi-quiet-finding flex flex-col items-center justify-center gap-6 text-center px-3 py-7" role="status">
      <span data-ivi-quiet-bloom={finding.ready===undefined?'evidence':finding.ready?'verified':'blocked'}><IviMark size={92}/></span>
      <div className="space-y-2 min-w-0 w-full">
        <p className="text-xs text-muted-foreground">{finding.eyebrow||'Dispatch readiness'}</p>
        <h3 className="text-2xl font-semibold tracking-tight leading-tight break-words">{finding.title}</h3>
        <p className="text-sm text-muted-foreground break-words">{finding.reason}</p>
      </div>
    </div>}
    <DetailRailActions><div data-ivi-quiet-actions>{details?<div key="readiness-details-actions" className="space-y-1">
      <WorkflowPrimary onClick={onClose}>{finding.closeLabel||'Return to unit'} <ArrowRight size={17} aria-hidden="true" className="ml-2"/></WorkflowPrimary>
      <WorkflowBack onClick={back}>Back <ChevronLeft size={16} aria-hidden="true"/></WorkflowBack>
    </div>:<div key="readiness-glance-action" ref={node=>{viewButton.current=node?.querySelector('button')||null;}}>
      <WorkflowPrimary onClick={openDetails}>View details <ArrowRight size={17} className="ml-2" aria-hidden="true"/></WorkflowPrimary>
    </div>}</div></DetailRailActions>
  </section>;
}
