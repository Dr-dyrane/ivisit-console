import {readinessReply} from '../iviReadiness';
import {useCallback,useEffect,useRef,useState} from 'react';
import {resolveReviewIntent,isDirectReviewQuestion,isCompletedRideQuestion,completedRideFollowup} from '../requestConversation';
import {resolveRequestRecordTurn} from '../requestRecordTurn';
import {needsSelectionHelp} from '../conversationLanguage';
import {getIviSocialReply} from '../groundedGuide';
import {runIviTurn,dispatchQuestion} from '../services/iviAgent';
import {listIviOfferRequests,prepareIviResponderOffer} from '../../../services/emergencyResponseService';
import {getReviewRequestEvidence,getCompletedRideEvidence} from '../../../services/emergencyService';
import {iviLanguagePreview,interpretIviQuestion,reviewIntentFromModel} from '../services/iviIntentService';

export function todayReviewSeed(proposal){
  if(proposal?.actionId!=='dashboard.explain')return null;
  const groups={};
  for(const [name,label,pattern] of [['requests','Requests',/^(\d+) to review$/],['approvals','Approvals',/^(\d+) waiting$/]]){
    const value=proposal.evidence?.find(item=>item.label===label)?.value;
    const match=String(value).match(pattern);
    if(match)groups[name]=Number(match[1]);else if(value==='Clear')groups[name]=0;
  }
  return Object.keys(groups).length?{groups,observedAt:new Date().toISOString(),turns:[]}:null;
}

export function useReviewConversation({tools,principalKey,profile,orgId,canNavigate,navigateRecord,navigateQueue,openRecordMap,onGuideIntent}){
  const [current,setCurrent]=useState(null);
  const state=useRef(null),pending=useRef(null),scope=useRef(principalKey);
  scope.current=principalKey;
  const update=useCallback(next=>{state.current=next;setCurrent(next);},[]);
  const clear=useCallback(()=>{pending.current?.abort();pending.current=null;update(null);},[update]);
  useEffect(()=>{clear();return ()=>pending.current?.abort();},[principalKey,clear]);
  const latestTools=useRef(tools);
  latestTools.current=tools;
  const run=useCallback(async(question,intent,seed=state.current)=>{
    if(!seed||seed.scope!==scope.current||pending.current)return false;
    if(!intent)return false;
    const append=(answer,extra={})=>update({...seed,...extra,pending:false,pendingQuestion:null,stage:null,turns:[...seed.turns,{question,answer,observedAt:extra.checkedAt||extra.evidence?.observedAt}].slice(-8)});
    if(intent.action==='clarify'){append({title:'Which group?',body:'Do you mean requests or approvals?',choices:intent.choices},{clarification:intent.next});return true;}
    if(intent.action==='unresolved'){append({title:'Choose a group',body:'Review Today again to establish the current queue.'});return true;}
    const controller=new AbortController();
    pending.current=controller;
    const isCurrent=()=>pending.current===controller&&scope.current===seed.scope&&!controller.signal.aborted;
    const onStage=stage=>{if(isCurrent())update({...seed,pending:true,pendingQuestion:question,stage});};
    const expectedScope={id:profile?.id,role:profile?.role,organization_id:profile?.organization_id||orgId||null};
    let result;
    try {
      result=await runIviTurn({
        seed,intent,isCurrent,signal:controller.signal,onStage,
        tools:{
          command:key=>latestTools.current.command(key),
          canRead:key=>canNavigate('/emergencies')&&latestTools.current.canRead(key),
        },
        readers:{
          review:abortSignal=>getReviewRequestEvidence({expectedScope,abortSignal}),
          completed:abortSignal=>getCompletedRideEvidence({expectedScope,abortSignal}),
          dispatchQueue:signal=>listIviOfferRequests(profile,signal),
          readiness:(signal,id)=>prepareIviResponderOffer(profile,id,{signal,isCurrent:()=>isCurrent()&&latestTools.current.canRead('readiness')}),
        },
      });
    }catch{
      if(!isCurrent())return true;
      result={answer:{title:'Review unavailable',body:'Try the check again.'}};
    }
    if(!isCurrent())return true;
    pending.current=null;
    let {answer,evidence}=result;
    if(answer.handoff&&!canNavigate(answer.handoff==='requests'?'/emergencies':'/verification')){answer={...answer,handoff:undefined};}
    if(seed.completedMode){
      append(answer,{completedEvidence:evidence,checkedAt:evidence?.observedAt});
      if(answer.openId&&canNavigate('/emergencies')&&latestTools.current.canRead('completed'))navigateRecord(answer.openId);
      return true;
    }
    if(seed.dispatchMode){
      append(answer,{refs:result.refs||[],queueCount:result.queueCount,selectedId:result.selectedId,checkedAt:result.observedAt});
      if(answer.openId&&canNavigate('/emergencies'))navigateRecord(answer.openId);
      return true;
    }
    const extra={activeGroup:intent.group,clarification:null};
    if(intent.group==='requests'&&evidence?.availability==='available'&&evidence.complete){
      extra.evidence=evidence;extra.groups={...seed.groups,requests:evidence.count};
      extra.selectedId=answer.changed?null:answer.selectedId!==undefined?answer.selectedId:seed.selectedId;
      extra.visibleIds=answer.rows?.slice(0,4).map(row=>row.id)||seed.visibleIds;
    }else if(intent.group==='requests'){extra.evidence=null;extra.selectedId=null;extra.visibleIds=[];}
    append(answer,extra);
    if(answer.openId&&canNavigate('/emergencies'))navigateRecord(answer.openId);
    return true;
  },[profile,orgId,canNavigate,navigateRecord,update]);
  const factual=useCallback(question=>{
    const completedMode=isCompletedRideQuestion(question);
    const intent=completedMode?{action:'completed'}:dispatchQuestion(question);
    if(!intent)return false;
    const seed={scope:principalKey,groups:{},turns:[],completedMode,dispatchMode:!completedMode};
    void run(question,intent,seed);
    return true;
  },[principalKey,run]);
  const interpret=useCallback(async(question,seed,fallbackIntent=null)=>{
    if(!iviLanguagePreview||!seed||seed.scope!==scope.current||pending.current)return false;
    const controller=new AbortController();pending.current=controller;
    update({...seed,pending:true,pendingQuestion:question,stage:'Understanding your question'});
    const result=await interpretIviQuestion(question,{context:'review',activeGroup:seed.activeGroup,signal:controller.signal,onProgress:stage=>{
      if(pending.current===controller&&scope.current===seed.scope)update({...seed,pending:true,pendingQuestion:question,stage:stage==='fallback'?'Trying another interpreter':'Understanding your question'});
    }});
    if(controller.signal.aborted||pending.current!==controller||scope.current!==seed.scope)return true;
    pending.current=null;
    if(result?.kind==='guide'&&onGuideIntent){
      if(result.topic==='dispatch'&&seed.selectedId&&seed.activeGroup==='requests'){
        await run(question,{action:'assign',group:'requests'},seed);
        return true;
      }
      update(null);
      onGuideIntent(question,result.topic);
      return true;
    }
    const intent=reviewIntentFromModel(result,seed)||fallbackIntent;
    if(intent){await run(question,intent,seed);return true;}
    update({...seed,pending:false,pendingQuestion:null,stage:null,turns:[...seed.turns,{question,answer:{title:result?'Choose a workflow':'Ivi is using verified guidance',body:result?'I cannot connect that question to this review. Ask about the request queue, or open a new chat for a different workflow.':'Language assistance is unavailable. Try “Which request came in first?” or “Show the rest”.'}}].slice(-8)});
    return true;
  },[run,update,onGuideIntent]);
  const recordTurn=useCallback((question,proposal,seed)=>{
    if(pending.current||!canNavigate('/emergencies'))return false;
    if(seed&&seed.scope!==scope.current)return false;
    const turn=resolveRequestRecordTurn(question,proposal,{previousPayment:seed?.turns.at(-1)?.answer?.title==='Recorded payment'});
    if(!turn)return false;
    const base=seed||{scope:principalKey,groups:{},recordMode:true,recordProposal:proposal,turns:[]};
    const append=answer=>{if(base.scope===scope.current)update({...base,turns:[...base.turns,{question,answer}].slice(-8)});};
    if(turn.answer){append(turn.answer);return true;}
    if(!canNavigate('/map')||!openRecordMap){
      append({title:'Live Map unavailable',body:'Your current role cannot open Live Map for this request.'});
      return true;
    }
    // Only an explicit read-only navigation uses the already-scoped command.
    // Mutations still go through the owning draft and confirmation flow.
    const beforeNavigation=state.current;
    void Promise.resolve(openRecordMap(turn.mapAction)).catch(()=>{
      if(state.current!==beforeNavigation)return;
      append({title:'Live Map unavailable',body:'I couldn’t open this request on the map. The request is still here.'});
    });
    return true;
  },[canNavigate,openRecordMap,principalKey,update]);
  const start=useCallback((proposal,question)=>{
    if(readinessReply(question))return false;
    if(recordTurn(question,proposal))return true;
    if(factual(question))return true;
    const seed=todayReviewSeed(proposal);if(!seed)return false;
    const intent=resolveReviewIntent(question,seed);if(!intent&&!iviLanguagePreview)return false;
    const scoped={...seed,scope:principalKey};update(scoped);if(iviLanguagePreview&&(!intent||(!['open','clarify','assign'].includes(intent.action)&&!isDirectReviewQuestion(question))))void interpret(question,scoped,intent);else if(intent)void run(question,intent,scoped);return true;
  },[principalKey,update,run,interpret,factual,recordTurn]);
  const ask=useCallback(question=>{
    const seed=state.current;
    if(!pending.current&&readinessReply(question))return false;
    const social=getIviSocialReply(question);
    if(social&&seed&&!pending.current){update({...seed,turns:[...seed.turns,{question,answer:social}].slice(-8)});return true;}
    const clarifySelection=()=>{
      if(!seed||seed.scope!==scope.current||pending.current||!needsSelectionHelp(question))return false;
      const readKey=seed.dispatchMode?'dispatchQueue':'review';
      if(!latestTools.current.canRead(readKey)){
        update({...seed,refs:[],visibleIds:[],selectedId:null,turns:[{question,answer:{title:'Access unavailable',body:'This check isn’t available in your current workspace.'}}]});
        return true;
      }
      const last=seed.turns.at(-1);
      const answer={title:seed.dispatchMode?'Which ride?':'Which request?',body:seed.dispatchMode?'Choose a ride below or ask “Show dispatch queue” to refresh the list.':'Use a position like “Show the first one” or ask “Which request came in first?”',rows:last?.answer?.rows};
      update({...seed,turns:[...seed.turns,{question,answer,observedAt:last?.observedAt}].slice(-8)});
      return true;
    };
    if(seed?.recordMode&&recordTurn(question,seed.recordProposal,seed))return true;
    if(seed?.dispatchMode){
      const dispatch=dispatchQuestion(question,true);
      if(dispatch){void run(question,dispatch);return true;}
      return factual(question)||clarifySelection();
    }
    if(factual(question))return true;
    if(seed?.completedMode){
      const intent=completedRideFollowup(question,seed.completedEvidence);
      if(!intent)return false;
      if(intent.action==='chooseCompleted'){
        if(!pending.current)update({...seed,turns:[...seed.turns,{question,answer:{title:'Which ride?',body:'Choose a completed ride from the results or check again.',rows:seed.completedEvidence?.rows||[]}}].slice(-8)});
        return true;
      }
      void run(question,intent,seed);
      return true;
    }
    if(seed?.recordMode)return false;
    const intent=resolveReviewIntent(question,seed);
    if(!intent&&clarifySelection())return true;
    if(iviLanguagePreview&&seed&&(!intent||(!['open','clarify','assign'].includes(intent.action)&&!isDirectReviewQuestion(question)))){
      void interpret(question,seed,intent);
      return true;
    }
    if(!intent)return false;
    void run(question,intent);
    return true;
  },[run,interpret,factual,update,recordTurn]);
  const choose=useCallback(group=>{const next=state.current?.clarification;if(next)void run(group,{...next,group});},[run]);
  const open=useCallback(id=>{
    const seed=state.current;
    if(seed?.dispatchMode){
      const index=(seed.selectedId?[seed.selectedId]:seed.refs)?.indexOf(id);
      if(index>=0){
        const open=seed.selectedId===id;
        void run(open?'Open request':'Check readiness',{action:open?'openRide':'checkRide',index});
      }
      return;
    }
    if(seed?.completedMode){if(seed.completedEvidence?.rows?.some(row=>row.id===id))void run('Open request',{action:'openCompleted',recordId:id},seed);return;}
    const index=seed?.visibleIds?.indexOf(id);
    if(index>=0)void run('Open request',{action:'open',group:'requests',index});
  },[run]);
  const stop=useCallback(()=>{pending.current?.abort();pending.current=null;if(state.current)update({...state.current,pending:false,pendingQuestion:null,stage:null});},[update]);
  const handoff=useCallback(group=>{const path=group==='requests'?'/emergencies':'/verification';if(canNavigate(path))navigateQueue(path);},[canNavigate,navigateQueue]);
  return {review:current?.scope===principalKey?current:null,start,ask,choose,open,stop,handoff,clear};
}
