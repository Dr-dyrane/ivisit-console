import {readinessReply} from '../iviReadiness';
import React, {useEffect,useLayoutEffect,useRef,useState} from 'react';
import { ArrowRight, ChevronLeft, ChevronRight, MoreHorizontal } from 'lucide-react';
import { WorkflowGroup, WorkflowRow, WorkflowPrimary, WorkflowProgress } from '../../../components/modals/hospital/HospitalWorkflowLayout';
import {TapButton} from '../../../components/mobile/canon/Tap';
import {bedIdentity,facilityIdentity,fleetIdentity} from '../../../constants/recordIdentity';
import { navigationIdentity } from '../../../config/navigationIdentity';
import { getCopilotCommand } from '../registry/copilotCommandRegistry';
import {useAuth} from '../../../contexts/AuthContext';
import {DemoRosterSheet} from '../../../components/pages/users/DemoRosterSheet';
import {InviteUserModal} from '../../../components/modals/InviteUserModal';
import {HospitalCreateSheet} from '../../../components/pages/hospitals/HospitalCreateSheet';
import {bindIviTools} from '../registry/iviToolRegistry';
import {IviBedCapacityPanel} from './IviBedCapacityPanel';
import {isDoctorCreateQuestion} from '../iviDoctorCreateIntent';
import {isBedCapacityQuestion} from '../iviBedIntent';
import {canOfferIviBedCapacity} from '../../../services/hospitals/iviBedCapacity';
import {IviSchedulePanel} from './IviSchedulePanel';
import {isScheduleCreateQuestion,canOfferIviSchedule} from '../iviScheduleIntent';
import {lookupIviWorkflowKnowledge,getIviOnboardingKnowledge,lookupSpecificIviHowTo} from '../iviWorkflowKnowledge';
import {IviDispatchPanel,isDispatchDraftQuestion} from './IviDispatchPanel';
import {canOfferIviDispatch} from '../../../services/emergencyResponseService';
import {SupportSubmissionPanel} from './SupportSubmissionPanel';
import {canSubmitSupportRequest} from '../../../services/support-tickets/submission';
import {motion,useReducedMotion} from 'framer-motion';
import {DetailRailActions} from '../../../components/console/WorkspaceStage';
import {IviMark} from './IviMark';
import {IviPresence} from './IviPresence';
import './iviBloomEntrance.css';
import {CopilotComposer} from './CopilotComposer';
import {privateVoiceReply} from '../hooks/useIviVoiceConversation';
import { findGuideTopics, getGuideAccessAdvice, safeArchiveQuestion, getGuideTopicTitle, getGuideContextTopic, getGuideCapabilityReply, getGuideFollowup, getDispatchBlockerFollowup } from '../groundedGuide';

import {iviLanguagePreview,iviGuideLanguageEnabled,interpretIviQuestion} from '../services/iviIntentService';
import {getReviewMemory,canResumeReview} from '../reviewMemory';
import {ReviewConversationPanel} from "./ReviewConversationPanel";

export const GroundedGuidePanel = props=>props.review?<ReviewConversationPanel key={props.review.scope} review={props.review} allowOffer={props.topics?.some(topic=>topic.id==='dispatch')} onAsk={props.onReviewAsk} onChoose={props.onReviewChoose} onOpen={props.onReviewOpen} onStop={props.onReviewStop} onHandoff={props.onReviewHandoff} profile={props.profile} onBusy={props.onBusy} onDraftStateChange={props.onDraftStateChange} onSnapshot={props.onSnapshot} sessionId={props.sessionId} archiveId={props.archiveId}/>:<GuideContent {...props}/>;

const GuideContent = ({topics=[],pathname,onOpenWorkflow,profile,onBusy,onOpenExistingHospital,canCreateHospital=false,initialQuestion='',initialTopic=null,contextReply=null,onDraftStateChange,sessionId,archiveId,restoredSnapshot,onResumeRecent,onSnapshot,onReviewToday,onFactualAsk,onLocalMapAsk,onPresentationChange}) => {
  const tools=bindIviTools(topics,{
    'add-hospital':canCreateHospital,
    'invite-staff':true,
    'invite-driver':true,
    support:canSubmitSupportRequest(profile),
    dispatch:canOfferIviDispatch(profile),
    schedules:canOfferIviSchedule(profile),
    beds:canOfferIviBedCapacity(profile),
  });
  const {isIsolatedDemo,demoRoster}=useAuth();
  const pending = isIsolatedDemo && demoRoster;
  const matchesFor = question => pending && /\badd (?:a |a new )?user\b/i.test(question)
    ? topics.filter(entry=>entry.id==='invite-staff') : findGuideTopics(question,topics);
  const direct=(question,entry)=>Boolean(tools.draft(entry?.id))&&(
    entry.id==='add-hospital'&&/^(?:(?:i (?:want|need) to|please) +)?(?:add|register|claim)(?: +a| +an)?(?: +new)? +hospital[.!]?$/i.test(question.trim())||
    entry.id==='support'&&/^(?:(?:i (?:want|need) to|please) +)?(?:create|submit|open|raise)(?: +a| +an| +new)? +support (?:request|ticket)[.!]?$/i.test(question.trim())||
    entry.id==='dispatch'&&isDispatchDraftQuestion(question)||
    entry.id==='schedules'&&isScheduleCreateQuestion(question)||
    entry.id==='beds'&&isBedCapacityQuestion(question));
  const initialOnboarding=!initialTopic&&(!restoredSnapshot&&readinessReply(initialQuestion)||getIviOnboardingKnowledge(initialQuestion,{profile,pathname}));
  const initialSpecific=!isDoctorCreateQuestion(initialQuestion)&&!isBedCapacityQuestion(initialQuestion)&&!initialTopic&&!restoredSnapshot&&!getGuideAccessAdvice(initialQuestion,profile,topics).length?lookupSpecificIviHowTo(initialQuestion,{allowedTopics:topics,profile,pathname}):null;
  const firstMatches=initialOnboarding||initialSpecific?[]:initialTopic?topics.filter(topic=>topic.id===initialTopic):initialQuestion?(isScheduleCreateQuestion(initialQuestion)&&topics.some(t=>t.id==='schedules')?topics.filter(t=>t.id==='schedules'):matchesFor(initialQuestion)):null;
  const firstSelected=firstMatches?.length===1?firstMatches[0]:null;
  const restoredTurns=restoredSnapshot?.turns||[];
  const [reviewKind,setReviewKind]=useState(()=>getReviewMemory(restoredSnapshot?.reviewKind)?restoredSnapshot.reviewKind:null);
  const restoredReview=getReviewMemory(reviewKind);
  const restoredTopic=topics.find(topic=>topic.id===restoredSnapshot?.guideState?.topicId);
  const resumeGuide=restoredTopic&&restoredTurns.length>0;
  const [voiceTurn,setVoiceTurn]=useState(0);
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
  const [knowledge,setKnowledge]=useState(()=>initialOnboarding?{...initialOnboarding,kind:'knowledge',navigationTopic:null}:initialSpecific||(initialQuestion&&!initialTopic&&!firstMatches?.length&&!getGuideAccessAdvice(initialQuestion,profile,topics).length?lookupIviWorkflowKnowledge(initialQuestion,{allowedTopics:topics,profile,pathname}):null));
  const [capabilityReply,setCapabilityReply]=useState(()=>getGuideCapabilityReply(initialQuestion,null,profile,topics));
  const contextTopic=useRef(initialTopic||getGuideContextTopic(initialQuestion)||restoredTopic?.id||[...restoredTurns].reverse().map(entry=>getGuideContextTopic(entry.question)).find(Boolean));
  const languagePending=useRef(null);
  useEffect(()=>()=>{languagePending.current?.abort();languagePending.current=null;},[profile?.id,profile?.organization_id,profile?.role,profile?.staff_departed_at]);
  const resolveLanguage=async(question,activeTopic)=>{
    if(!iviGuideLanguageEnabled)return;
    languagePending.current?.abort();const controller=new AbortController();languagePending.current=controller;
    setLanguageUnavailable(false);
    setLanguageStage('Understanding your question');
    const result=await interpretIviQuestion(question,{activeTopic,signal:controller.signal,onProgress:stage=>{
      if(languagePending.current===controller&&!controller.signal.aborted)setLanguageStage(stage==='fallback'?'Trying another interpreter':'Understanding your question');
    }});
    if(languagePending.current!==controller||controller.signal.aborted)return;
    languagePending.current=null;setLanguageStage(null);
    if(result?.kind==='guide'){
      setLanguageTopic(result.topic);const topic=topics.find(entry=>entry.id===result.topic);
      if(topic){setMatches([topic.id]);if(iviLanguagePreview){contextTopic.current=topic.id;setSelectedId(topic.id);setStep(0);}}
    }else if(!result&&iviLanguagePreview)setLanguageUnavailable(true);
  };
  useEffect(()=>{
    if(initialQuestion&&!initialTopic&&!firstMatches?.length&&!restoredSnapshot&&!capabilityReply&&!knowledge&&!getGuideContextTopic(initialQuestion))void resolveLanguage(initialQuestion);
    // Initial composer handoff only; subsequent turns use ask().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[]);
  const stopLanguage=()=>{languagePending.current?.abort();languagePending.current=null;setLanguageStage(null);setLanguageUnavailable(true);};
  const selected=topics.find(topic=>topic.id===selectedId);
  const deepGuide=Boolean(creating||(!knowledge&&!capabilityReply&&selected?.steps?.length>1));
  useLayoutEffect(()=>{onPresentationChange?.(deepGuide);return()=>onPresentationChange?.(false);},[deepGuide,onPresentationChange]);
  // Standalone mobile guide steps have their own controls rather than the
  // workflow header. Restore only lost focus after replacing those controls.
  useLayoutEffect(()=>{
    if(!onPresentationChange||!deepGuide)return;
    const frame=requestAnimationFrame(()=>{
      const stack=activeTurn.current?.closest('[data-mobile-stack="true"]');
      if(!stack?.isConnected||document.activeElement!==document.body)return;
      (stack.querySelector('[data-ivi-guide-next]:enabled')||stack.querySelector('[data-ivi-guide-back]:enabled')||stack.querySelector('[aria-label="Close Ivi"]:enabled')||stack).focus({preventScroll:true});
    });
    return()=>cancelAnimationFrame(frame);
  },[deepGuide,onPresentationChange,selectedId,step]);
  const draft=tools.draft(selectedId);
  const knowledgeTopic=knowledge && tools.workflow(knowledge.id)?.topic;
  // A scoped Map answer is already resolved. Its words are not a workflow request.
  const denied=knowledge||capabilityReply?.ephemeral?[]:getGuideAccessAdvice(languageTopic?getGuideTopicTitle(languageTopic):turn,profile,topics);
  useEffect(()=>{if(!turn)return;const frame=requestAnimationFrame(()=>activeTurn.current?.scrollIntoView?.({block:'start',behavior:reduceMotion?'instant':'smooth'}));return ()=>cancelAnimationFrame(frame);},[turn,reduceMotion]);
  const pendingTopic = pending && draft && selected?.id.startsWith('invite-');
  const currentReply=creating==='pending' ? {title:'Pending people',body:'Demo only. No account or invitation.'} : knowledge?{title:knowledge.title,body:knowledge.body}:capabilityReply?{title:capabilityReply.title,body:capabilityReply.body}:selected?{title:creating?(selected.id==='add-hospital'?'Hospital registration workflow':selected.id==='dispatch'?'Responder offer workflow':selected.id==='schedules'?'Staff scheduling workflow':selected.id.startsWith('invite-')?'Staff invitation workflow':selected.id==='beds'?'Bed capacity workflow':'Support submission workflow'):selected.steps[step]?.title,body:creating?(settled==='rehearsed'?'Demo review completed. No invitation was sent.':settled==='confirmed'?(selected.id==='beds'?'Demo change verified.':'Submission confirmed.'):settled==='uncertain'?'Submission could not be confirmed. Check the owning workspace before retrying.':'Draft opened. Submission is not implied.'):followupNote||selected.steps[step]?.body}:denied.length?{title:'Access unavailable',body:denied.map(item=>item.detail).join(' ')}:{title:matches?.length?'Choose a workflow.':'No verified guide matched.'};
  // Only public, deterministic guide copy can speak. Map evidence, draft
  // values, live summaries and archived content never enter speech synthesis.
  const voiceReply={key:voiceTurn,pending:Boolean(languageStage),text:capabilityReply?.ephemeral||creating?privateVoiceReply:[currentReply.title,currentReply.body].filter(Boolean).join('. ')};
  const archiveReply=capabilityReply?.ephemeral?{title:"Map",body:"Map result shown. Ask again for the current view."}:currentReply;
  const snapshot=JSON.stringify({turns:(turn?[...history,{question:turn,response:archiveReply}].slice(-7):history).map(entry=>({...entry,question:safeArchiveQuestion(entry.question)})),guideState:selected&&!creating&&!settled?{topicId:selected.id,step}:undefined,reviewKind:reviewKind||undefined});
  useEffect(()=>{if(!languageStage)onSnapshot?.(archiveId??sessionId,JSON.parse(snapshot));},[onSnapshot,sessionId,archiveId,snapshot,languageStage]);
  const archive=()=>{if(turn)setHistory(previous=>[...previous,{question:turn,response:archiveReply}].slice(-6));};
  const closeWorkflow=()=>{if(settled){archive();setTurn("");setSelectedId(null);setMatches(null);}setCreating(false);setSettled(null);};
  const priority=['add-hospital','requests','map','support','settings'];
  const rank=entry=>getCopilotCommand(entry.commandId)?.destination?.split('?')[0]===pathname?-10:priority.includes(entry.id)?priority.indexOf(entry.id):10;
  const suggestions=[...topics].sort((a,b)=>rank(a)-rank(b));
  const choose=(entry,keepTurn=false)=>{setReviewKind(null);setKnowledge(null);if(!turn&&!keepTurn)setTurn(entry.title);setSelectedId(entry.id);contextTopic.current=entry.id;setCapabilityReply(null);setFollowupNote(null);setStep(0);setError(false);};
  const ask=question=>{
    if(languageStage)return;
    setVoiceTurn(previous=>previous+1);
    const lesson=readinessReply(question,knowledge);
    if(lesson){
      archive();setTurn(question);setKnowledge(lesson);setSelectedId(null);setMatches([]);
      setReviewKind(null);setCapabilityReply(null);setLanguageTopic(null);setLanguageUnavailable(false);
      setSubmitted(true);setFollowupNote(null);setStep(0);setSettled(null);setError(false);
      contextTopic.current=null;
      return;
    }
    const mapAnswer=onLocalMapAsk?.(question,capabilityReply?.ephemeral===true);
    if(mapAnswer){
      archive();setTurn(question);setSelectedId(null);setCreating(false);setSettled(null);setKnowledge(null);setReviewKind(null);setLanguageTopic(null);setLanguageUnavailable(false);setMatches([]);setSubmitted(true);
      setCapabilityReply({kind:'social',title:'Map',body:mapAnswer,topicIds:[],ephemeral:true});return;
    }
    if(onFactualAsk?.(question))return;
    if(restoredReview&&/^(?:recheck|refresh|check again|check now)[.!?]?$/i.test(question.trim())&&canResumeReview(reviewKind,tools)){
      if(restoredReview.refresh&&onFactualAsk?.(restoredReview.refresh))return;
      if(!restoredReview.refresh){void onOpenWorkflow(restoredReview.topic);return;}
    }
    setReviewKind(null);
    if(/^(?:continue (?:my |the )?previous guide|continue (?:my |the )?last guide|what was i doing)[?.!]?$/i.test(question.trim())&&onResumeRecent?.())return;
    const active=selectedId||(iviLanguagePreview?languageTopic:null)||contextTopic.current;
    const followup=getGuideFollowup(question,active);
    const blocker=selectedId==='dispatch'&&topics.some(topic=>topic.id==='dispatch')?getDispatchBlockerFollowup(question):null;
    const previousStep=step;
    archive();setKnowledge(null);setFollowupNote(null);setLanguageTopic(null);setLanguageUnavailable(false);setTurn(question);setSelectedId(null);setCreating(false);setSettled(null);setStep(0);setError(false);setShowAll(false);
    if(isDoctorCreateQuestion(question)||isBedCapacityQuestion(question)){
      const id=isDoctorCreateQuestion(question)?'add-doctor':'beds';
      const topic=topics.find(entry=>entry.id===id);
      setCapabilityReply(null);setMatches(topic?[id]:[]);setSubmitted(true);
      if(topic){choose(topic,true);if(direct(question,topic))setCreating(true);}
      return;
    }
    if(blocker){
      setCapabilityReply(null);setMatches([active]);choose(topics.find(topic=>topic.id===active),true);
      setStep(previousStep);setFollowupNote(blocker);setSubmitted(true);
      return;
    }
    if(followup){
      const topic=topics.find(entry=>entry.id===active);
      if(!topic){setLanguageTopic(active);setMatches([]);setCapabilityReply(null);setSubmitted(true);return;}
      setCapabilityReply(null);setMatches([active]);choose(topic,true);setSubmitted(true);
      if(followup==='next')setStep(Math.min(topic.steps.length-1,previousStep+1));
      else if(followup==='back')setStep(Math.max(0,previousStep-1));
      else if(followup==='draft'){
        if(tools.draft(active))setCreating(true);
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
    const specific=!getGuideAccessAdvice(question,profile,topics).length?lookupSpecificIviHowTo(question,{allowedTopics:topics,profile,pathname}):null;
    if(specific){setKnowledge(specific);setMatches([]);setSubmitted(true);return;}
    const found=isScheduleCreateQuestion(question)&&topics.some(t=>t.id==='schedules')?topics.filter(t=>t.id==='schedules'):matchesFor(question);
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
    {turn&&<div key={"reply:"+turn} data-ivi-reply-mark data-ivi-thinking={Boolean(languageStage)} className="flex items-center gap-2"><IviMark size={30}/></div>}
    {denied.length>0&&<div role="status" className="space-y-3 px-1"><p className="text-sm font-semibold">Access unavailable</p>{denied.map(item=><div key={item.id} className="space-y-1"><p className="text-sm font-medium">{item.title}</p><p className="text-sm leading-relaxed text-muted-foreground">{item.detail}</p></div>)}</div>}
    {languageStage?<div role="status" className="flex items-center justify-between text-sm text-muted-foreground px-1">{languageStage}<TapButton className="min-h-11 px-2" onClick={stopLanguage}>Stop</TapButton></div>:reply}
    {!activeWorkflow&&<DetailRailActions>{iviLanguagePreview&&<p className="text-xs text-muted-foreground text-center mb-2">AI preview · Use fictional examples only</p>}<CopilotComposer onAsk={ask} disabled={Boolean(languageStage)} voiceReply={voiceReply}/></DetailRailActions>}
  </motion.section>;
  if(restoredReview&&!turn)return conversation(<div className="space-y-3 px-1">
    {canResumeReview(reviewKind,tools)&&(restoredReview.refresh?onFactualAsk:onOpenWorkflow)?<WorkflowPrimary onClick={()=>restoredReview.refresh?onFactualAsk?.(restoredReview.refresh):onOpenWorkflow(restoredReview.topic)}>{restoredReview.refresh?'Check now':getCopilotCommand(tools.command(restoredReview.topic)?.command?.id)?.label||'Open workspace'}<ArrowRight size={16}/></WorkflowPrimary>:<p role="status" className="text-sm text-muted-foreground">This check is unavailable in your current workspace.</p>}
  </div>);
  if(creating&&draft&&selected?.id==="add-hospital")return conversation(<HospitalCreateSheet embedded profile={profile} onClose={closeWorkflow} onSettlement={setSettled} onBusy={onBusy} onOpenExisting={onOpenExistingHospital} onOpenFacilities={open}/>,true);
  if(creating==='pending' && pendingTopic) return conversation(<DemoRosterSheet embedded adding
    roster={pending} onSettlement={setSettled} preset={selected.id==='invite-driver'?'driver':null} onClose={closeWorkflow}/>,true);
  if(creating===true&&draft&&selected?.id.startsWith('invite-'))return conversation(<InviteUserModal embedded isOpen preset={selected.id==='invite-driver'?'driver':null} key={JSON.stringify([profile?.id,profile?.role,profile?.organization_id,selected.id])} onClose={closeWorkflow} onBusy={onBusy} onSettlement={setSettled}/>,true);
  if(creating&&draft&&selected?.id==="support")return conversation(<SupportSubmissionPanel profile={profile} onCancel={closeWorkflow} onSettlement={setSettled} onOpenSupport={open} onBusy={onBusy}/>,true);
  if(creating&&draft&&selected?.id==='schedules')return conversation(<IviSchedulePanel profile={profile} onCancel={closeWorkflow} onSettlement={setSettled} onOpenSchedules={open} onBusy={onBusy}/>,true);
  if(creating&&draft&&selected?.id==='beds')return conversation(<IviBedCapacityPanel profile={profile} onCancel={closeWorkflow} onSettlement={setSettled} onOpenBeds={open} onBusy={onBusy}/>,true);
  if(creating&&draft&&selected?.id==='dispatch')return conversation(<IviDispatchPanel profile={profile} onCancel={closeWorkflow} onSettlement={setSettled} onOpenRequests={open} onBusy={onBusy}/>,true);
  if(selected){
    const current=selected.steps[step],last=step===selected.steps.length-1;
    return conversation(<section aria-label="Workflow guide" className="space-y-3">
      {followupNote&&<p className="px-1 text-sm leading-relaxed text-muted-foreground">{followupNote}</p>}
      {!initialQuestion&&turn===selected.title&&<TapButton className="min-h-[44px] flex items-center gap-1 text-sm text-muted-foreground px-1" onClick={()=>{archive();setTurn('');setSelectedId(null);setMatches(null);setSubmitted(false);setShowAll(false);}}><ChevronLeft size={18}/>Browse guides</TapButton>}
      <div className="surface-card rounded-card p-5 space-y-5">
        <p className="text-xs font-semibold text-muted-foreground">{pendingTopic ? selected.id==='invite-driver'?'Add or invite a driver':'Add or invite a user' : selected.title}</p>
        <WorkflowProgress step={step+1} total={selected.steps.length}/>
        <div aria-live="polite" className="space-y-2"><h3 className="text-xl font-semibold text-foreground">{current.title}</h3><p className="text-sm leading-relaxed text-muted-foreground">{pendingTopic && step===0
            ? 'Check Users first. Add user saves a pending person. Invite user rehearses an invitation. Neither grants access.'
            : current.body}</p></div>
        <div className="flex items-center justify-between gap-2">
          {step>0?<TapButton data-ivi-guide-back className="min-h-[44px] flex items-center gap-1 text-sm font-medium rounded-pill px-2" onClick={()=>{setFollowupNote(null);setStep(step-1);}}><ChevronLeft size={16}/>Back</TapButton>:<span/>}
          {!last&&<TapButton data-ivi-guide-next className="min-h-[44px] flex items-center gap-1 text-sm font-semibold rounded-pill px-2 text-foreground" onClick={()=>{setFollowupNote(null);setStep(step+1);}}>Continue<ChevronRight size={16}/></TapButton>}
        </div>
      </div>
      {error&&<p role="alert" className="text-sm text-destructive px-2">This workflow could not be opened. Try again.</p>}
      {pendingTopic && <TapButton data-visual-role="workflow-secondary"
        className="min-h-12 w-full rounded-button surface-control text-sm font-medium"
        onClick={()=>{setSettled(null);setCreating('pending');}}>Add user</TapButton>}
      {draft&&<WorkflowPrimary onClick={()=>{setSettled(null);setCreating(true);}}>{pendingTopic?'Invite user':draft.label}<ArrowRight size={16}/></WorkflowPrimary>}
      {draft?
        <TapButton data-visual-role="workflow-secondary" className="min-h-12 w-full flex items-center justify-center gap-2 rounded-button text-sm font-medium text-foreground hover:bg-foreground/5" onClick={open} disabled={opening}>{opening?'Opening…':getCopilotCommand(selected.commandId)?.label}<ChevronRight size={16} aria-hidden="true"/></TapButton>:
        <WorkflowPrimary onClick={open} disabled={opening}>{opening?'Opening…':getCopilotCommand(selected.commandId)?.label}<ArrowRight size={16} className="ml-2" aria-hidden="true"/></WorkflowPrimary>}
    </section>);
  }
  if(knowledge)return conversation(<div role="status" className="space-y-3 px-1"><h3 className="text-sm font-semibold">{knowledge.title}</h3><p className="text-sm text-muted-foreground leading-relaxed">{knowledge.body}</p>{knowledgeTopic&&topics.find(t=>t.id===knowledgeTopic)&&<TapButton className="min-h-11 flex gap-1 items-center text-sm" onClick={()=>choose(topics.find(t=>t.id===knowledgeTopic),true)}>Continue to guide<ChevronRight size={16}/></TapButton>}</div>);
  if(denied.length&&!matches?.length)return conversation(null);
  const candidates=capabilityReply?capabilityReply.topicIds.map(id=>topics.find(entry=>entry.id===id)).filter(Boolean):matches?.length?topics.filter(entry=>matches.includes(entry.id)):suggestions;
  const visible=showAll?candidates:candidates.slice(0,4);
  const groups=Array.from({length:Math.ceil(visible.length/4)},(_,index)=>visible.slice(index*4,index*4+4));
  const identity=entry=>({beds:bedIdentity('all'),pricing:facilityIdentity.price_range,fleet:fleetIdentity.unit}[entry.id]||navigationIdentity(getCopilotCommand(entry.commandId).destination.split('?')[0]));
  return conversation(<section aria-label="Ask Ivi" className="space-y-4">
    {!submitted&&<div className="min-h-[min(42vh,320px)] flex flex-col items-center justify-center text-center space-y-5 px-4"><IviPresence size={64}/><h2 className="text-2xl font-semibold tracking-tight text-foreground">What would you like to do?</h2><div className="flex flex-wrap items-center justify-center gap-x-3">{onReviewToday&&<TapButton className="min-h-11 text-sm text-muted-foreground flex items-center gap-1" onClick={onReviewToday}>Review today<ChevronRight size={16}/></TapButton>}<TapButton className="min-h-11 text-sm text-muted-foreground flex items-center gap-1" onClick={()=>setBrowse(!browse)}>{browse?"Hide guides":"Browse guides"}<ChevronRight size={16}/></TapButton></div></div>}
    {capabilityReply&&<div role="status" className="px-1 space-y-1"><p className="text-sm font-semibold">{capabilityReply.title}</p><p className="text-sm text-muted-foreground whitespace-pre-line">{capabilityReply.body}</p></div>}
    {submitted&&turn&&!denied.length&&!capabilityReply&&<p role="status" className="px-1 text-sm text-muted-foreground">{matches?.length?'Choose the workflow you meant.':languageUnavailable?'Language assistance is unavailable. Choose a verified guide below.':'No verified guide matched. Choose an available topic below.'}</p>}
    {capabilityReply?.kind!=='social'&&!(capabilityReply?.kind==='bed-recommendation'&&!candidates.length)&&((submitted&&turn)||browse)&&(visible.length>0?<>{!capabilityReply&&<p className="px-1 text-xs font-semibold text-muted-foreground">{showAll||matches?.length?'Available guides':'Suggested guides'}</p>}<>{groups.map((group,index)=><WorkflowGroup key={index} family="navigation" iconRows>{group.map(entry=><WorkflowRow key={entry.id} label={entry.title} {...identity(entry)} onClick={()=>choose(entry)}/>)}</WorkflowGroup>)}</>{candidates.length>4&&<WorkflowRow label={showAll?'Show fewer':'See more ('+(candidates.length-4)+')'} icon={MoreHorizontal} tone='muted' onClick={()=>setShowAll(value=>!value)}/>}</>:<p className="surface-card rounded-card p-4 text-sm text-muted-foreground">There are no verified guides for your current role yet.</p>)}
  </section>);
};
