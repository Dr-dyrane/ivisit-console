import React, {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {ChevronRight} from 'lucide-react';
import {TapButton} from '../../../components/mobile/canon/Tap';
import {WorkflowGroup,WorkflowRow,WorkflowPrimary} from '../../../components/modals/hospital/HospitalWorkflowLayout';
import {bedIdentity,requestIdentity} from '../../../constants/recordIdentity';
import {DetailRailActions} from '../../../components/console/WorkspaceStage';
import {IviMark} from './IviMark';
import {CopilotComposer} from './CopilotComposer';
import {privateVoiceReply} from '../hooks/useIviVoiceConversation';
import {requestAgeText} from '../requestConversation';
import {iviLanguagePreview} from '../services/iviIntentService';
import {IviDispatchPanel} from './IviDispatchPanel';
import {archiveReview} from '../reviewMemory';
import {canOfferIviDispatch} from '../../../services/emergencyResponseService';

const rowIdentity = row => {
  if (row.completedAt || row.serviceType === 'ambulance') return requestIdentity.ambulance;
  if (row.serviceType === 'bed') return bedIdentity('all');
  return requestIdentity.clinicalRecord;
};

export function ReviewConversationPanel({review,onAsk,onChoose,onOpen,onHandoff,onStop,profile,onBusy,onDraftStateChange,allowOffer=false,onSnapshot,sessionId,archiveId}){
  const snapshot=JSON.stringify(archiveReview(review));
  useEffect(()=>{const saved=JSON.parse(snapshot);if(saved)onSnapshot?.(archiveId??sessionId,saved);},[snapshot,onSnapshot,sessionId,archiveId]);
  const [offer,setOffer]=useState(null),[settled,setSettled]=useState(false);
  const ready=review.dispatchMode&&!review.pending&&review.turns.at(-1)?.answer?.ready===true&&
    review.refs?.includes(review.selectedId)&&Number.isSafeInteger(review.queueCount)&&allowOffer&&canOfferIviDispatch(profile);
  const activeOffer=offer?.scope===review.scope&&allowOffer&&canOfferIviDispatch(profile)?offer:null;
  useLayoutEffect(()=>{onDraftStateChange?.(Boolean(activeOffer&&!settled));return()=>onDraftStateChange?.(false);},[activeOffer,settled,onDraftStateChange]);
  useEffect(()=>{if(!allowOffer||!canOfferIviDispatch(profile)){setOffer(null);setSettled(false);}},[allowOffer,profile]);
  const startOffer=()=>{if(ready){setSettled(false);setOffer({scope:review.scope,selection:{id:review.selectedId,refs:[...review.refs],count:review.queueCount}});}};
  const ask=question=>{
    if(ready&&/^(?:(?:please|can you|could you) +)?(?:prepare|review) (?:the |an? )?(?:responder )?offer[.!?]?$/i.test(String(question||'').trim())){startOffer();return;}
    onAsk(question);
  };
  const latest=useRef(null);
  useEffect(()=>{latest.current?.scrollIntoView({block:'nearest',behavior:'instant'});},[review.turns.length,review.pending]);
  const {groups,observedAt}=review;
  return <section aria-label="Ivi request conversation" className="space-y-6 text-base leading-6">
    {!review.completedMode&&!review.dispatchMode&&!review.recordMode&&<div className="flex gap-2 items-start"><IviMark/><div className="min-w-0 flex-1 space-y-1">
      <p className="font-semibold">Today</p>
      {'requests' in groups&&<p>{groups.requests} {groups.requests===1?'request':'requests'} to review.</p>}
      {'approvals' in groups&&<p>{groups.approvals} {groups.approvals===1?'approval':'approvals'} waiting.</p>}
      <p className="text-xs text-muted-foreground">Today · viewed {new Date(observedAt).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</p>
    </div></div>}
    {review.turns.map((turn,i)=>{
      const answer=turn.answer,active=i===review.turns.length-1&&!review.pending;
      return <div key={i} className="space-y-5" ref={i===review.turns.length-1?latest:null}>
        <p className="ml-auto max-w-[87%] w-fit surface-card rounded-card px-4 py-3 whitespace-pre-wrap break-words">{turn.question}</p>
        {answer&&<div className="flex gap-2 items-start"><IviMark/><div className="min-w-0 flex-1 space-y-3" aria-live="polite">
          <div className="space-y-1 break-words">
            <p className="font-semibold">{answer.title}</p>
            <p>{answer.body}</p>
          </div>
          {active&&!activeOffer&&answer.rows?.length>0&&<><WorkflowGroup family="navigation" iconRows>{answer.rows.slice(0,4).map((row,index)=><WorkflowRow key={row.id} label={row.patientName||row.displayId||'Request '+(index+1)} detail={row.dispatchCandidate?(answer.ready?'Open request':'Check readiness'):row.completedAt?'Completed '+new Date(row.completedAt).toLocaleString():requestAgeText(row,turn.observedAt)} directAction {...rowIdentity(row)} onClick={()=>onOpen(row.id)}/>)}</WorkflowGroup>{answer.rows.length>4&&<p className="text-xs text-muted-foreground">Showing first four. Open Requests for the full queue.</p>}</>}
          {active&&!activeOffer&&answer.choices?.map(choice=><TapButton key={choice} className="min-h-11 flex items-center gap-1 text-sm" onClick={()=>onChoose(choice)}>{choice==='requests'?'Requests':'Approvals'}<ChevronRight size={16}/></TapButton>)}
          {active&&!activeOffer&&answer.handoff&&<TapButton className="min-h-11 flex items-center gap-1 text-sm" onClick={()=>onHandoff(answer.handoff)}>Review {answer.handoff}<ChevronRight size={16}/></TapButton>}
          {active&&turn.observedAt&&<p className="text-xs text-muted-foreground">Requests · checked {new Date(turn.observedAt).toLocaleTimeString([], {hour:'numeric',minute:'2-digit'})}</p>}
        </div></div>}
      </div>;
    })}
    {activeOffer?<IviDispatchPanel key={activeOffer.scope} profile={profile} initialSelection={activeOffer.selection} onCancel={()=>{setOffer(null);setSettled(false);}} onOpenRequests={()=>onHandoff('requests')} onSettlement={()=>setSettled(true)} onBusy={onBusy}/>:ready&&<WorkflowPrimary onClick={startOffer}>Prepare offer <ChevronRight size={16}/></WorkflowPrimary>}
    {review.pending&&review.pendingQuestion&&<p className="ml-auto max-w-[87%] w-fit surface-card rounded-card px-4 py-3 whitespace-pre-wrap break-words">{review.pendingQuestion}</p>}
    {review.pending&&<div role="status" className="flex items-center gap-2 text-sm text-muted-foreground"><span data-ivi-thinking="true" className="shrink-0"><IviMark size={26}/></span>{review.stage||'Checking requests'}<TapButton onClick={onStop} className="ml-auto min-h-11 px-2">Stop</TapButton></div>}
    {!activeOffer&&<DetailRailActions>{iviLanguagePreview&&<p className="text-xs text-muted-foreground text-center mb-2">AI preview · Use fictional examples only</p>}<CopilotComposer onAsk={ask} disabled={review.pending} voiceReply={{key:review.turns.at(-1),pending:review.pending,text:privateVoiceReply}}/></DetailRailActions>}
  </section>;
}
