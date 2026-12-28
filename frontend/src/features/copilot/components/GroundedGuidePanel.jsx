import React, {useEffect,useLayoutEffect,useRef,useState} from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import { WorkflowGroup, WorkflowRow, WorkflowPrimary, WorkflowProgress } from '../../../components/modals/hospital/HospitalWorkflowLayout';
import {TapButton} from '../../../components/mobile/canon/Tap';
import {bedIdentity,facilityIdentity,fleetIdentity} from '../../../constants/recordIdentity';
import { navigationIdentity } from '../../../config/navigationIdentity';
import { getCopilotCommand } from '../registry/copilotCommandRegistry';
import {HospitalCreateSheet} from '../../../components/pages/hospitals/HospitalCreateSheet';
import {IviSchedulePanel} from './IviSchedulePanel';
import {isScheduleCreateQuestion,canOfferIviSchedule} from '../iviScheduleIntent';
import {lookupIviWorkflowKnowledge,getIviOnboardingKnowledge} from '../iviWorkflowKnowledge';
import {IviDispatchPanel,isDispatchDraftQuestion} from './IviDispatchPanel';
import {canOfferIviDispatch} from '../../../services/emergencyResponseService';
import {SupportSubmissionPanel} from './SupportSubmissionPanel';
import {canSubmitSupportRequest} from '../../../services/support-tickets/submission';
import {motion,useReducedMotion} from 'framer-motion';
import {DetailRailActions} from '../../../components/console/WorkspaceStage';
import {IviMark} from './IviMark';
import {CopilotComposer} from './CopilotComposer';
import { findGuideTopics, getGuideAccessAdvice, safeArchiveQuestion, getGuideTopicTitle, getGuideContextTopic, getGuideCapabilityReply, getGuideFollowup } from '../groundedGuide';

import {iviLanguagePreview,interpretIviQuestion} from '../services/iviIntentService';
import {ReviewConversationPanel} from "./ReviewConversationPanel";

export const GroundedGuidePanel = props=>props.review?<ReviewConversationPanel review={props.review} onAsk={props.onReviewAsk} onChoose={props.onReviewChoose} onOpen={props.onReviewOpen} onStop={props.onReviewStop} onHandoff={props.onReviewHandoff}/>:<GuideContent {...props}/>;

const GuideContent = ({topics=[],pathname,onOpenWorkflow,profile,onBusy,onOpenExistingHospital,canCreateHospital=false,initialQuestion='',initialTopic=null,contextReply=null,onDraftStateChange,sessionId,archiveId,restoredSnapshot,onResumeRecent,onSnapshot,onReviewToday,onFactualAsk}) => {
  const direct=(question,entry)=>entry?.id==='add-hospital'&&canCreateHospital&&/^(?:(?:i (?:want|need) to|please) +)?(?:add|register|claim)(?: +a| +an)?(?: +new)? +hospital[.!]?$/i.test(question.trim())||entry?.id==='support'&&canSubmitSupportRequest(profile)&&/^(?:(?:i (?:want|need) to|please) +)?(?:create|submit|open|raise)(?: +a| +an| +new)? +support (?:request|ticket)[.!]?$/i.test(question.trim())||entry?.id==='dispatch'&&canOfferIviDispatch(profile)&&isDispatchDraftQuestion(question)||entry?.id==='schedules'&&canOfferIviSchedule(profile)&&isScheduleCreateQuestion(question);
  const initialOnboarding=!initialTopic&&getIviOnboardingKnowledge(initialQuestion,{profile,pathname});
  const firstMatches=initialOnboarding?[]:initialTopic?topics.filter(topic=>topic.id===initialTopic):initialQuestion?(isScheduleCreateQuestion(initialQuestion)&&topics.some(t=>t.id==='schedules')?topics.filter(t=>t.id==='schedules'):findGuideTopics(initialQuestion,topics)):null;
  const firstSelected=firstMatches?.length===1?firstMatches[0]:null;
  const restoredTurns=restoredSnapshot?.turns||[];
  const restoredTopic=topics.find(topic=>topic.id===restoredSnapshot?.guideState?.topicId);
  const resumeGuide=restoredTopic&&restoredTurns.length>0;
  const [history,setHistory]=useState(()=>resumeGuide?restoredTurns.slice(0,-1):restoredTurns);
  const [turn,setTurn]=useState(()=>resumeGuide?restoredTurns.at(-1).question:initialQuestion);
  const activeTurn=useRef(null);
  const reduceMotion=useReducedMotion();
  const [creating,setCreating]=useState(()=>Boolean(!restoredSnapshot&&!initialTopic&&initialQuestion&&direct(initialQuestion,firstSelected)));
  const [settled,setSettled]=useState(null);
  useLayoutEffect(()=>{onDraftStateChange?.(creating&&!settled);return ()=>onDraftStateChange?.(false);},[creating,settled,onDraftStateChange]);
  const [matches,setMatches]=useState(()=>firstMatches?.map(entry=>entry.id)||null);
  const [selectedId,setSelectedId]=useState(()=>restoredTopic?.id||firstSelected?.id||null);
  const [step,setStep]=useState(()=>resumeGuide?Math.max(0,Math.min(restoredSnapshot.guideState.step||0,restoredTopic.steps.length-1)):0);
  const [opening,setOpening]=useState(false);
  const [error,setError]=useState(false);
  const [submitted,setSubmitted]=useState(Boolean(initialQuestion||restoredTurns.length));
  const [showAll,setShowAll]=useState(false);
  const [browse,setBrowse]=useState(false);
  const [languageStage,setLanguageStage]=useState(null);
  const [languageTopic,setLanguageTopic]=useState(initialTopic);
  const [languageUnavailable,setLanguageUnavailable]=useState(false);
  const [followupNote,setFollowupNote]=useState(null);
  const [knowledge,setKnowledge]=useState(()=>initialOnboarding?{...initialOnboarding,kind:'knowledge',navigationTopic:null}:initialQuestion&&!initialTopic&&!firstMatches?.length&&!getGuideAccessAdvice(initialQuestion,profile,topics).length?lookupIviWorkflowKnowledge(initialQuestion,{allowedTopics:topics,profile,pathname}):null);
  const [capabilityReply,setCapabilityReply]=useState(()=>getGuideCapabilityReply(initialQuestion,null,profile,topics));
  const contextTopic=useRef(initialTopic||getGuideContextTopic(initialQuestion)||restoredTopic?.id||[...restoredTurns].reverse().map(entry=>getGuideContextTopic(entry.question)).find(Boolean));
  const languagePending=useRef(null);
  useEffect(()=>()=>languagePending.current?.abort(),[]);
  const resolveLanguage=async(question,activeTopic)=>{
    if(!iviLanguagePreview)return;
    languagePending.current?.abort();const controller=new AbortController();languagePending.current=controller;
    setLanguageUnavailable(false);setLanguageStage('Understanding your question');
    const result=await interpretIviQuestion(question,{activeTopic,signal:controller.signal,onProgress:stage=>{
      if(languagePending.current===controller&&!controller.signal.aborted)setLanguageStage(stage==='fallback'?'Trying another interpreter':'Understanding your question');
    }});
    if(languagePending.current!==controller||controller.signal.aborted)return;
    languagePending.current=null;setLanguageStage(null);
    if(result?.kind==='guide'){
      setLanguageTopic(result.topic);contextTopic.current=result.topic;const topic=topics.find(entry=>entry.id===result.topic);
      if(topic){setMatches([topic.id]);setSelectedId(topic.id);setStep(0);}
    }else if(!result)setLanguageUnavailable(true);
  };
  useEffect(()=>{
    if(initialQuestion&&!initialTopic&&!firstMatches?.length&&!restoredSnapshot&&!capabilityReply&&!knowledge&&!getGuideContextTopic(initialQuestion))void resolveLanguage(initialQuestion);
    // Initial composer handoff only; subsequent turns use ask().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  const stopLanguage=()=>{languagePending.current?.abort();languagePending.current=null;setLanguageStage(null);setLanguageUnavailable(true);};
  const selected=topics.find(topic=>topic.id===selectedId);
  const denied=knowledge?[]:getGuideAccessAdvice(languageTopic?getGuideTopicTitle(languageTopic):turn,profile,topics);
  useEffect(()=>{if(!turn)return;const frame=requestAnimationFrame(()=>activeTurn.current?.scrollIntoView?.({block:'start',behavior:reduceMotion?'instant':'smooth'}));return ()=>cancelAnimationFrame(frame);},[turn,reduceMotion]);
  const currentReply=knowledge?{title:knowledge.title,body:knowledge.body}:capabilityReply?{title:capabilityReply.title,body:capabilityReply.body}:selected?{title:creating?(selected.id==='add-hospital'?'Hospital registration workflow':selected.id==='dispatch'?'Responder offer workflow':selected.id==='schedules'?'Staff scheduling workflow':'Support submission workflow'):selected.steps[step]?.title,body:creating?(settled==='confirmed'?'Submission confirmed.':settled==='uncertain'?'Submission could not be confirmed. Check the owning workspace before retrying.':'Draft opened. Submission is not implied.'):followupNote||selected.steps[step]?.body}:denied.length?{title:'Access unavailable',body:denied.map(item=>item.detail).join(' ')}:{title:matches?.length?'Choose a workflow.':'No verified guide matched.'};
  const snapshot=JSON.stringify({turns:(turn?[...history,{question:turn,response:currentReply}].slice(-7):history).map(entry=>({...entry,question:safeArchiveQuestion(entry.question)})),guideState:selected&&!creating&&!settled?{topicId:selected.id,step}:undefined});
  useEffect(()=>{if(!languageStage)onSnapshot?.(archiveId??sessionId,JSON.parse(snapshot));},[onSnapshot,sessionId,archiveId,snapshot,languageStage]);
  const archive=()=>{if(turn)setHistory(previous=>[...previous,{question:turn,response:currentReply}].slice(-6));};
  const closeWorkflow=()=>{if(settled){archive();setTurn("");setSelectedId(null);setMatches(null);}setCreating(false);setSettled(null);};
  const priority=['add-hospital','requests','map','support','settings'];
  const rank=entry=>getCopilotCommand(entry.commandId)?.destination?.split('?')[0]===pathname?-10:priority.includes(entry.id)?priority.indexOf(entry.id):10;
  const suggestions=[...topics].sort((a,b)=>rank(a)-rank(b));
  const choose=(entry,keepTurn=false)=>{setKnowledge(null);if(!turn&&!keepTurn)setTurn(entry.title);setSelectedId(entry.id);contextTopic.current=entry.id;setCapabilityReply(null);setFollowupNote(null);setStep(0);setError(false);};
  const ask=question=>{
    if(languageStage)return;
    if(onFactualAsk?.(question))return;
    if(/^(?:continue (?:my |the )?previous guide|continue (?:my |the )?last guide|what was i doing)[?.!]?$/i.test(question.trim())&&onResumeRecent?.())return;
    const active=selectedId||languageTopic||contextTopic.current;
    const followup=getGuideFollowup(question,active);
    const previousStep=step;
    archive();setKnowledge(null);setFollowupNote(null);setLanguageTopic(null);setLanguageUnavailable(false);setTurn(question);setSelectedId(null);setCreating(false);setSettled(null);setStep(0);setError(false);setShowAll(false);
    if(followup){
      const topic=topics.find(entry=>entry.id===active);
      if(!topic){setLanguageTopic(active);setMatches([]);setCapabilityReply(null);setSubmitted(true);return;}
      setCapabilityReply(null);setMatches([active]);choose(topic,true);setSubmitted(true);
      if(followup==='next')setStep(Math.min(topic.steps.length-1,previousStep+1));
      else if(followup==='back')setStep(Math.max(0,previousStep-1));
      else if(followup==='draft'){
        if((active==='add-hospital'&&canCreateHospital)||(active==='support'&&canSubmitSupportRequest(profile))||(active==='dispatch'&&canOfferIviDispatch(profile))||(active==='schedules'&&canOfferIviSchedule(profile)))setCreating(true);
        else {setStep(topic.steps.length-1);setFollowupNote('I can guide you there. Confirm the action in its workspace.');}
      }else {setStep(Math.min(previousStep,topic.steps.length-1));if(active==='dispatch')setFollowupNote(['Selecting the exact request prevents an offer being sent for the wrong ride.','An available vehicle is not necessarily eligible for an offer. Check payment, staffing and current availability in the request workflow.','An offer is not an acceptance. The responder must accept before the ride progresses.'][Math.min(previousStep,2)]);}
      return;
    }
    const onboarding=getIviOnboardingKnowledge(question,{profile,pathname});
    if(onboarding){setCapabilityReply(null);setKnowledge({...onboarding,kind:'knowledge',navigationTopic:null});setMatches([]);setSubmitted(true);return;}
    const capability=getGuideCapabilityReply(question,active,profile,topics);
    setCapabilityReply(capability);
    if(capability){setMatches(capability.topicIds);setSubmitted(true);return;}
    const mentioned=getGuideContextTopic(question);if(mentioned)contextTopic.current=mentioned;
    const found=isScheduleCreateQuestion(question)&&topics.some(t=>t.id==='schedules')?topics.filter(t=>t.id==='schedules'):findGuideTopics(question,topics);
    if(!found.length&&!getGuideAccessAdvice(question,profile,topics).length){const grounded=lookupIviWorkflowKnowledge(question,{allowedTopics:topics,profile});if(grounded){setKnowledge(grounded);setMatches([]);setSubmitted(true);return;}}
    setMatches(found.map(entry=>entry.id));setSubmitted(true);
    if(found.length===1){choose(found[0],true);if(direct(question,found[0]))setCreating(true);}else if(!found.length&&!mentioned)void resolveLanguage(question,active);
  };
  const open=async()=>{
    if(opening||!selected)return;
    setOpening(true);setError(false);
    try {if(!await onOpenWorkflow(selected.id))setError(true);} catch {setError(true);} finally {setOpening(false);}
  };
  const conversation=(reply,activeWorkflow=false)=><motion.section aria-label="Ivi conversation" initial={restoredSnapshot&&!reduceMotion?{opacity:0}:false} animate={{opacity:1}} transition={{duration:.18}} className="space-y-4">
    {contextReply&&<div className="flex items-start gap-2"><IviMark size={30}/><div className="min-w-0 flex-1 space-y-1"><p className="text-sm font-semibold">{contextReply.title}</p>{contextReply.summary&&<p className="text-sm text-muted-foreground">{contextReply.summary}</p>}</div></div>}
    {history.map((entry,index)=><div className="space-y-2" key={index}><p className="ml-auto max-w-[87%] w-fit surface-card rounded-card px-4 py-3 text-sm whitespace-pre-wrap break-words">{entry.question}</p><div className="flex items-start gap-2 text-sm"><IviMark size={24}/><div className="min-w-0 flex-1 space-y-1"><p className="font-medium">{entry.response.title}</p>{entry.response.body&&<p className="text-muted-foreground">{entry.response.body}</p>}</div></div></div>)}
    {turn&&<motion.p ref={activeTurn} key={turn} style={{scrollMarginTop:'var(--workflow-header-clearance,0px)'}} initial={reduceMotion?false:{opacity:0,y:4}} animate={{opacity:1,y:0}} transition={{duration:0.18}} className="ml-auto max-w-[87%] w-fit surface-card rounded-card px-4 py-3 text-sm whitespace-pre-wrap break-words">{turn}</motion.p>}
    {turn&&<div className="flex items-center gap-2"><IviMark size={30}/></div>}
    {denied.length>0&&<div role="status" className="space-y-3 px-1"><p className="text-sm font-semibold">Access unavailable</p>{denied.map(item=><div key={item.id} className="space-y-1"><p className="text-sm font-medium">{item.title}</p><p className="text-sm leading-relaxed text-muted-foreground">{item.detail}</p></div>)}</div>}
    {languageStage?<div role="status" className="flex items-center justify-between text-sm text-muted-foreground px-1">{languageStage}<TapButton className="min-h-11 px-2" onClick={stopLanguage}>Stop</TapButton></div>:reply}
    {!activeWorkflow&&<DetailRailActions>{iviLanguagePreview&&<p className="text-xs text-muted-foreground text-center mb-2">AI preview · Use fictional examples only</p>}<CopilotComposer onAsk={ask} disabled={Boolean(languageStage)}/></DetailRailActions>}
  </motion.section>;
  if(creating&&selected?.id==="add-hospital"&&canCreateHospital)return conversation(<HospitalCreateSheet embedded profile={profile} onClose={closeWorkflow} onSettlement={setSettled} onBusy={onBusy} onOpenExisting={onOpenExistingHospital} onOpenFacilities={open}/>,true);
  if(creating&&selected?.id==="support"&&canSubmitSupportRequest(profile))return conversation(<SupportSubmissionPanel profile={profile} onCancel={closeWorkflow} onSettlement={setSettled} onOpenSupport={open} onBusy={onBusy}/>,true);
  if(creating&&selected?.id==='schedules'&&canOfferIviSchedule(profile))return conversation(<IviSchedulePanel profile={profile} onCancel={closeWorkflow} onSettlement={setSettled} onOpenSchedules={open} onBusy={onBusy}/>,true);
  if(creating&&selected?.id==='dispatch'&&canOfferIviDispatch(profile))return conversation(<IviDispatchPanel profile={profile} onCancel={closeWorkflow} onSettlement={setSettled} onOpenRequests={open} onBusy={onBusy}/>,true);
  if(selected){
    const current=selected.steps[step],last=step===selected.steps.length-1;
    return conversation(<section aria-label="Workflow guide" className="space-y-3">
      {followupNote&&<p className="px-1 text-sm leading-relaxed text-muted-foreground">{followupNote}</p>}
      {!initialQuestion&&turn===selected.title&&<TapButton className="min-h-[44px] flex items-center gap-1 text-sm text-muted-foreground px-1" onClick={()=>{archive();setTurn('');setSelectedId(null);setMatches(null);setSubmitted(false);setShowAll(false);}}><ChevronLeft size={18}/>Browse guides</TapButton>}
      <div className="surface-card rounded-card p-5 space-y-5">
        <p className="text-xs font-semibold text-muted-foreground">{selected.title}</p>
        <WorkflowProgress step={step+1} total={selected.steps.length}/>
        <div aria-live="polite" className="space-y-2"><h3 className="text-xl font-semibold text-foreground">{current.title}</h3><p className="text-sm leading-relaxed text-muted-foreground">{current.body}</p></div>
        <div className="flex items-center justify-between gap-2">
          {step>0?<TapButton className="min-h-[44px] flex items-center gap-1 text-sm font-medium rounded-pill px-2" onClick={()=>{setFollowupNote(null);setStep(step-1);}}><ChevronLeft size={16}/>Back</TapButton>:<span/>}
          {!last&&<TapButton className="min-h-[44px] flex items-center gap-1 text-sm font-semibold rounded-pill px-2 text-foreground" onClick={()=>{setFollowupNote(null);setStep(step+1);}}>Continue<ChevronRight size={16}/></TapButton>}
        </div>
      </div>
      {error&&<p role="alert" className="text-sm text-destructive px-2">This workflow could not be opened. Try again.</p>}
      {selected.id==="add-hospital"&&canCreateHospital&&<WorkflowPrimary onClick={()=>{setSettled(null);setCreating(true);}}>Start here<ArrowRight size={16} className="ml-2"/></WorkflowPrimary>}
      {selected.id==="support"&&canSubmitSupportRequest(profile)&&<WorkflowPrimary onClick={()=>{setSettled(null);setCreating(true);}}>Create here<ArrowRight size={16} className="ml-2"/></WorkflowPrimary>}
      {selected.id==='schedules'&&canOfferIviSchedule(profile)&&<WorkflowPrimary onClick={()=>{setSettled(null);setCreating(true);}}>Create here<ArrowRight size={16} className="ml-2"/></WorkflowPrimary>}
      {selected.id==='dispatch'&&canOfferIviDispatch(profile)&&<WorkflowPrimary onClick={()=>{setSettled(null);setCreating(true);}}>Prepare offer<ArrowRight size={16} className="ml-2"/></WorkflowPrimary>}
      {(selected.id==='add-hospital'&&canCreateHospital)||(selected.id==='support'&&canSubmitSupportRequest(profile))||(selected.id==='dispatch'&&canOfferIviDispatch(profile))||(selected.id==='schedules'&&canOfferIviSchedule(profile))?
        <TapButton data-visual-role="workflow-secondary" className="min-h-12 w-full flex items-center justify-center gap-2 rounded-button text-sm font-medium text-foreground hover:bg-foreground/5" onClick={open} disabled={opening}>{opening?'Opening…':getCopilotCommand(selected.commandId)?.label}<ChevronRight size={16} aria-hidden="true"/></TapButton>:
        <WorkflowPrimary onClick={open} disabled={opening}>{opening?'Opening…':getCopilotCommand(selected.commandId)?.label}<ArrowRight size={16} className="ml-2" aria-hidden="true"/></WorkflowPrimary>}
    </section>);
  }
  if(knowledge)return conversation(<div role="status" className="space-y-3 px-1"><h3 className="text-sm font-semibold">{knowledge.title}</h3><p className="text-sm text-muted-foreground leading-relaxed">{knowledge.body}</p>{knowledge.navigationTopic&&topics.find(t=>t.id===knowledge.navigationTopic)&&<TapButton className="min-h-11 flex gap-1 items-center text-sm" onClick={()=>choose(topics.find(t=>t.id===knowledge.navigationTopic),true)}>Continue to guide<ChevronRight size={16}/></TapButton>}</div>);
  if(denied.length&&!matches?.length)return conversation(null);
  const candidates=capabilityReply?capabilityReply.topicIds.map(id=>topics.find(entry=>entry.id===id)).filter(Boolean):matches?.length?topics.filter(entry=>matches.includes(entry.id)):suggestions;
  const visible=showAll?candidates:candidates.slice(0,4);
  const groups=Array.from({length:Math.ceil(visible.length/4)},(_,index)=>visible.slice(index*4,index*4+4));
  const identity=entry=>({beds:bedIdentity('all'),pricing:facilityIdentity.price_range,fleet:fleetIdentity.unit}[entry.id]||navigationIdentity(getCopilotCommand(entry.commandId).destination.split('?')[0]));
  return conversation(<section aria-label="Ask Ivi" className="space-y-4">
    {!submitted&&<div className="min-h-[min(42vh,320px)] flex flex-col items-center justify-center text-center space-y-5 px-4"><IviMark size={64}/><h2 className="text-2xl font-semibold tracking-tight text-foreground">What would you like to do?</h2><div className="flex flex-wrap items-center justify-center gap-x-3">{onReviewToday&&<TapButton className="min-h-11 text-sm text-muted-foreground flex items-center gap-1" onClick={onReviewToday}>Review today<ChevronRight size={16}/></TapButton>}<TapButton className="min-h-11 text-sm text-muted-foreground flex items-center gap-1" onClick={()=>setBrowse(!browse)}>{browse?"Hide guides":"Browse guides"}<ChevronRight size={16}/></TapButton></div></div>}
    {capabilityReply&&<div role="status" className="px-1 space-y-1"><p className="text-sm font-semibold">{capabilityReply.title}</p><p className="text-sm text-muted-foreground">{capabilityReply.body}</p></div>}
    {submitted&&turn&&!denied.length&&!capabilityReply&&<p role="status" className="px-1 text-sm text-muted-foreground">{matches?.length?'Choose the workflow you meant.':languageUnavailable?'Language assistance is unavailable. Choose a verified guide below.':'No verified guide matched. Choose an available topic below.'}</p>}
    {((submitted&&turn)||browse)&&(visible.length>0?<>{!capabilityReply&&<p className="px-1 text-xs font-semibold text-muted-foreground">{showAll||matches?.length?'Available guides':'Suggested guides'}</p>}<>{groups.map((group,index)=><WorkflowGroup key={index} family="navigation" iconRows>{group.map(entry=><WorkflowRow key={entry.id} label={entry.title} {...identity(entry)} onClick={()=>choose(entry)}/>)}</WorkflowGroup>)}</>{candidates.length>4&&<WorkflowRow label={showAll?'Show fewer':'See more ('+(candidates.length-4)+')'} icon={MoreHorizontal} tone='muted' onClick={()=>setShowAll(value=>!value)}/>}</>:<p className="surface-card rounded-card p-4 text-sm text-muted-foreground">There are no verified guides for your current role yet.</p>)}
  </section>);
};
