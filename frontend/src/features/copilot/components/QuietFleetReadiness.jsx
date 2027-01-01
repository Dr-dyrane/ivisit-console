import React,{useLayoutEffect,useRef,useState} from 'react';
import {ArrowRight,ChevronLeft} from 'lucide-react';
import {COPILOT_ACTION_IDS} from '../model/copilotContracts';
import {DetailRailActions} from '../../../components/console/WorkspaceStage';
import {WorkflowPrimary,WorkflowBack} from '../../../components/modals/hospital/HospitalWorkflowLayout';
import {IviMark} from './IviMark';
import {CopilotComposer} from './CopilotComposer';

// This presentation is only for the exact, already-scoped fleet readiness
// projection. Missing, conflicting or richer evidence uses the original
// renderer; this component cannot grant authority or infer readiness.
const blockers=Object.freeze({
  'Reported availability':'The unit is not available.',
  'Active staffing':'No active responder is linked.',
  'Responder eligibility':'Responder eligibility has not passed.',
  'Organization readiness':'Organization readiness has not passed.',
  'Facility readiness':'Facility readiness has not passed.',
  'Organization matches':'The organization does not match.',
  'Location':'The unit location is missing.',
  'Telemetry freshness':'Driver location is stale.',
  'Supported type':'The unit type is unsupported.',
  'No conflicting run':'There is a conflicting run.',
});

export function quietFleetFinding(proposal){
  if(proposal?.actionId!==COPILOT_ACTION_IDS.FLEET_READINESS_EXPLAIN||
    proposal.availability!=='available'||proposal.proposalOnly!==true||
    proposal.suggestedActions?.length!==0||typeof proposal.title!=='string'||!proposal.title||
    !Array.isArray(proposal.evidence)||proposal.evidence.length!==Object.keys(blockers).length+1)return null;
  const byLabel=new Map(proposal.evidence.map(item=>[item.label,item]));
  if(byLabel.size!==proposal.evidence.length||proposal.evidence.some(item=>item.description||item.copyText))return null;
  const checks=Object.keys(blockers).map(label=>byLabel.get(label));
  if(checks.some(item=>!item||!((item.value==='Passed'&&item.status==='ready')||(item.value==='Not passed'&&item.status==='attention'))))return null;
  const failed=checks.filter(item=>item.value==='Not passed');
  const ready=failed.length===0;
  const status=byLabel.get('Dispatch readiness');
  if(status?.value!==(ready?'Ready':'Not ready')||status.status!==(ready?'ready':'attention'))return null;
  return {
    title:ready?proposal.title+' passed its checks.':proposal.title+' is not ready.',
    reason:ready?'A matching request is still required.':failed.length===1?blockers[failed[0].label]:failed.length+' checks did not pass.',
    ready,
  };
}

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
  return <section aria-label="Fleet readiness guidance" data-ivi-quiet-readiness={details?'details':'glance'} className="min-w-0">
    {details?<div className="space-y-4 px-1 py-2">
      <IviMark size={40}/>
      <div className="space-y-1">
        <p className="text-xs text-muted-foreground">Dispatch readiness</p>
        <h3 ref={heading} tabIndex={-1} className="text-xl font-semibold break-words">{proposal.title}</h3>
      </div>
      <dl aria-label="Readiness evidence" className="surface-card rounded-card p-3 space-y-3">
        {proposal.evidence.map(item=><div key={item.label} className="flex min-w-0 items-baseline justify-between gap-3 text-sm">
          <dt className="min-w-0 text-muted-foreground break-words">{item.label}</dt>
          <dd className={`shrink-0 font-semibold text-right ${item.status==='ready'?'text-emerald-700 dark:text-emerald-300':'text-amber-800 dark:text-amber-300'}`}>{item.value}</dd>
        </div>)}
      </dl>
      <p className="text-xs text-muted-foreground">{proposal.guardrail}</p>
      {onAsk&&<div className="space-y-2">
        <button type="button" className="min-h-11 text-sm text-muted-foreground hover:text-foreground" aria-expanded={askOpen} onClick={()=>setAskOpen(value=>!value)}>Ask Ivi a question</button>
        {askOpen&&<CopilotComposer onAsk={onAsk}/>}
      </div>}
    </div>:<div className="ivi-quiet-finding flex flex-col items-center justify-center gap-6 text-center px-3 py-7" role="status">
      <span data-ivi-quiet-bloom={finding.ready?'verified':'blocked'}><IviMark size={92}/></span>
      <div className="space-y-2 min-w-0 w-full">
        <p className="text-xs text-muted-foreground">Dispatch readiness</p>
        <h3 className="text-2xl font-semibold tracking-tight leading-tight break-words">{finding.title}</h3>
        <p className="text-sm text-muted-foreground break-words">{finding.reason}</p>
      </div>
    </div>}
    <DetailRailActions><div data-ivi-quiet-actions>{details?<div key="readiness-details-actions" className="space-y-1">
      <WorkflowPrimary onClick={onClose}>Return to unit <ArrowRight size={17} aria-hidden="true" className="ml-2"/></WorkflowPrimary>
      <WorkflowBack onClick={back}>Back <ChevronLeft size={16} aria-hidden="true"/></WorkflowBack>
    </div>:<div key="readiness-glance-action" ref={node=>{viewButton.current=node?.querySelector('button')||null;}}>
      <WorkflowPrimary onClick={openDetails}>View details <ArrowRight size={17} className="ml-2" aria-hidden="true"/></WorkflowPrimary>
    </div>}</div></DetailRailActions>
  </section>;
}
