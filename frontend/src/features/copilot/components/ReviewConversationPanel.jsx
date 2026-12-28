import React, {useEffect,useRef} from 'react';
import {ChevronRight, Loader2} from 'lucide-react';
import {TapButton} from '../../../components/mobile/canon/Tap';
import {WorkflowGroup,WorkflowRow} from '../../../components/modals/hospital/HospitalWorkflowLayout';
import {requestIdentity} from '../../../constants/recordIdentity';
import {DetailRailActions} from '../../../components/console/WorkspaceStage';
import {IviMark} from './IviMark';
import {CopilotComposer} from './CopilotComposer';
import {requestAgeText} from '../requestConversation';
import {iviLanguagePreview} from '../services/iviIntentService';

export function ReviewConversationPanel({review,onAsk,onChoose,onOpen,onHandoff,onStop}){
  const latest=useRef(null);
  useEffect(()=>{latest.current?.scrollIntoView({block:'nearest',behavior:'instant'});},[review.turns.length,review.pending]);
  const {groups,observedAt}=review;
  return <section aria-label="Ivi request conversation" className="space-y-5">
    {!review.completedMode&&<div className="flex gap-2 items-start"><IviMark size={32}/><div className="min-w-0 flex-1 space-y-1">
      <p className="font-semibold">Today</p>
      {'requests' in groups&&<p className="text-sm">{groups.requests} requests to review.</p>}
      {'approvals' in groups&&<p className="text-sm">{groups.approvals} approvals waiting.</p>}
      <p className="text-xs text-muted-foreground">Today · viewed {new Date(observedAt).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</p>
    </div></div>}
    {review.turns.map((turn,i)=>{
      const answer=turn.answer,active=i===review.turns.length-1&&!review.pending;
      return <div key={i} className="space-y-3" ref={i===review.turns.length-1?latest:null}>
        <p className="ml-auto max-w-[87%] w-fit surface-card rounded-card px-4 py-3 text-sm break-words">{turn.question}</p>
        {answer&&<div className="flex gap-2 items-start"><IviMark size={26}/><div className="min-w-0 flex-1 space-y-3" aria-live="polite">
          <p className="font-semibold text-sm">{answer.title}</p><p className="text-sm text-muted-foreground">{answer.body}</p>
          {active&&answer.rows?.length>0&&<><WorkflowGroup family="navigation" iconRows>{answer.rows.slice(0,4).map((row,index)=><WorkflowRow key={row.id} label={row.patientName||row.displayId||'Request '+(index+1)} detail={row.completedAt?'Completed '+new Date(row.completedAt).toLocaleString():requestAgeText(row,turn.observedAt)} trailingValue="Open" metaValue {...requestIdentity.details} onClick={()=>onOpen(row.id)}/>)}</WorkflowGroup>{answer.rows.length>4&&<p className="text-xs text-muted-foreground">Showing first four. Open Requests for the full queue.</p>}</>}
          {active&&answer.choices?.map(choice=><TapButton key={choice} className="min-h-11 flex items-center gap-1 text-sm" onClick={()=>onChoose(choice)}>{choice==='requests'?'Requests':'Approvals'}<ChevronRight size={16}/></TapButton>)}
          {active&&answer.handoff&&<TapButton className="min-h-11 flex items-center gap-1 text-sm" onClick={()=>onHandoff(answer.handoff)}>Review {answer.handoff}<ChevronRight size={16}/></TapButton>}
          {active&&turn.observedAt&&<p className="text-xs text-muted-foreground">Requests · checked {new Date(turn.observedAt).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</p>}
        </div></div>}
      </div>;
    })}
    {review.pending&&review.pendingQuestion&&<p className="ml-auto max-w-[87%] w-fit surface-card rounded-card px-4 py-3 text-sm break-words">{review.pendingQuestion}</p>}
    {review.pending&&<div role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="animate-spin" size={16}/>{review.stage||'Checking requests'}<TapButton onClick={onStop} className="ml-auto min-h-11 px-2">Stop</TapButton></div>}
    <DetailRailActions>{iviLanguagePreview&&<p className="text-xs text-muted-foreground text-center mb-2">AI preview · Use fictional examples only</p>}<CopilotComposer onAsk={onAsk} disabled={review.pending}/></DetailRailActions>
  </section>;
}
