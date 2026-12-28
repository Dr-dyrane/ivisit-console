import {useCallback,useEffect,useRef,useState} from 'react';
import {resolveReviewIntent,isDirectReviewQuestion,buildReviewAnswer,isCompletedRideQuestion,buildCompletedRideAnswer} from '../requestConversation';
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

export function useReviewConversation({principalKey,profile,orgId,canNavigate,navigateRecord,navigateQueue,onGuideIntent}){
  const [current,setCurrent]=useState(null);
  const state=useRef(null),pending=useRef(null),scope=useRef(principalKey);
  scope.current=principalKey;
  const update=useCallback(next=>{state.current=next;setCurrent(next);},[]);
  const clear=useCallback(()=>{pending.current?.abort();pending.current=null;update(null);},[update]);
  useEffect(()=>{clear();return ()=>pending.current?.abort();},[principalKey,clear]);
  const run=useCallback(async(question,intent,seed=state.current)=>{
    if(!seed||seed.scope!==scope.current||pending.current)return false;
    if(!intent)return false;
    const append=(answer,extra={})=>update({...seed,...extra,pending:false,pendingQuestion:null,stage:null,turns:[...seed.turns,{question,answer,observedAt:extra.evidence?.observedAt}].slice(-8)});
    if(intent.action==='clarify'){append({title:'Which group?',body:'Do you mean requests or approvals?',choices:intent.choices},{clarification:intent.next});return true;}
    if(intent.action==='unresolved'){append({title:'Choose a group',body:'Review Today again to establish the current queue.'});return true;}
    const controller=new AbortController();pending.current=controller;update({...seed,pending:true,pendingQuestion:question,stage:'Checking requests'});
    let evidence;
    try{evidence=intent.group==='requests'&&canNavigate('/emergencies')?await getReviewRequestEvidence({expectedScope:{id:profile?.id,role:profile?.role,organization_id:profile?.organization_id||orgId||null},abortSignal:controller.signal}):{availability:'denied'};}
    catch{evidence={availability:'unavailable'};}
    if(controller.signal.aborted||pending.current!==controller||scope.current!==seed.scope)return true;
    pending.current=null;
    let answer=buildReviewAnswer(intent,seed,evidence);
    if(answer.handoff&&!canNavigate(answer.handoff==='requests'?'/emergencies':'/verification')){answer={...answer,handoff:undefined};}
    const extra={activeGroup:intent.group,clarification:null};
    if(intent.group==='requests'&&evidence.availability==='available'&&evidence.complete){
      extra.evidence=evidence;extra.groups={...seed.groups,requests:evidence.count};
      extra.selectedId=answer.changed?null:answer.selectedId!==undefined?answer.selectedId:seed.selectedId;
      extra.visibleIds=answer.rows?.slice(0,4).map(row=>row.id)||seed.visibleIds;
    }else if(intent.group==='requests'){extra.evidence=null;extra.selectedId=null;extra.visibleIds=[];}
    append(answer,extra);
    if(answer.openId&&canNavigate('/emergencies'))navigateRecord(answer.openId);
    return true;
  },[profile,orgId,canNavigate,navigateRecord,update]);
  const completed=useCallback(async(question)=>{
    if(!isCompletedRideQuestion(question)||pending.current)return false;
    const seed={scope:principalKey,groups:{},observedAt:new Date().toISOString(),turns:[],completedMode:true};
    const controller=new AbortController();pending.current=controller;
    update({...seed,pending:true,pendingQuestion:question,stage:'Checking completed rides'});
    let evidence;
    try{evidence=canNavigate('/emergencies')?await getCompletedRideEvidence({expectedScope:{id:profile?.id,role:profile?.role,organization_id:profile?.organization_id||orgId||null},abortSignal:controller.signal}):{availability:'denied'};}
    catch{evidence={availability:'unavailable'};}
    if(controller.signal.aborted||pending.current!==controller||scope.current!==seed.scope)return true;
    pending.current=null;
    update({...seed,turns:[{question,answer:buildCompletedRideAnswer(evidence),observedAt:evidence.observedAt}],completedEvidence:evidence});
    return true;
  },[principalKey,profile,orgId,canNavigate,update]);
  const interpret=useCallback(async(question,seed,fallbackIntent=null)=>{
    if(!iviLanguagePreview||!seed||seed.scope!==scope.current||pending.current)return false;
    const controller=new AbortController();pending.current=controller;
    update({...seed,pending:true,pendingQuestion:question,stage:'Understanding your question'});
    const result=await interpretIviQuestion(question,{context:'review',activeGroup:seed.activeGroup,signal:controller.signal,onProgress:stage=>{
      if(pending.current===controller&&scope.current===seed.scope)update({...seed,pending:true,pendingQuestion:question,stage:stage==='fallback'?'Trying another interpreter':'Understanding your question'});
    }});
    if(controller.signal.aborted||pending.current!==controller||scope.current!==seed.scope)return true;
    pending.current=null;
    if(result?.kind==='guide'&&onGuideIntent){update(null);onGuideIntent(question,result.topic);return true;}
    const intent=reviewIntentFromModel(result,seed)||fallbackIntent;
    if(intent){await run(question,intent,seed);return true;}
    update({...seed,pending:false,pendingQuestion:null,stage:null,turns:[...seed.turns,{question,answer:{title:result?'Choose a workflow':'Ivi is using verified guidance',body:result?'I cannot connect that question to this review. Ask about the request queue, or open a new chat for a different workflow.':'Language assistance is unavailable. Try “Which request came in first?” or “Show the rest”.'}}].slice(-8)});
    return true;
  },[run,update,onGuideIntent]);
  const start=useCallback((proposal,question)=>{
    if(isCompletedRideQuestion(question)){void completed(question);return true;}
    const seed=todayReviewSeed(proposal);if(!seed)return false;
    const intent=resolveReviewIntent(question,seed);if(!intent&&!iviLanguagePreview)return false;
    const scoped={...seed,scope:principalKey};update(scoped);if(iviLanguagePreview&&(!intent||(!['open','clarify'].includes(intent.action)&&!isDirectReviewQuestion(question))))void interpret(question,scoped,intent);else if(intent)void run(question,intent,scoped);return true;
  },[principalKey,update,run,interpret,completed]);
  const ask=useCallback(question=>{if(isCompletedRideQuestion(question)){void completed(question);return true;}const seed=state.current;if(seed?.completedMode)return false;const intent=resolveReviewIntent(question,seed);if(iviLanguagePreview&&seed&&(!intent||(!['open','clarify'].includes(intent.action)&&!isDirectReviewQuestion(question)))){void interpret(question,seed,intent);return true;}if(!intent)return false;void run(question,intent);return true;},[run,interpret,completed]);
  const choose=useCallback(group=>{const next=state.current?.clarification;if(next)void run(group,{...next,group});},[run]);
  const open=useCallback(id=>{
    const seed=state.current;
    if(seed?.completedMode){if(seed.scope===scope.current&&seed.completedEvidence?.rows?.some(row=>row.id===id)&&canNavigate('/emergencies'))navigateRecord(id);return;}
    const index=seed?.visibleIds?.indexOf(id);
    if(index>=0)void run('Open request',{action:'open',group:'requests',index});
  },[run,canNavigate,navigateRecord]);
  const stop=useCallback(()=>{pending.current?.abort();pending.current=null;if(state.current)update({...state.current,pending:false,pendingQuestion:null,stage:null});},[update]);
  const handoff=useCallback(group=>{const path=group==='requests'?'/emergencies':'/verification';if(canNavigate(path))navigateQueue(path);},[canNavigate,navigateQueue]);
  return {review:current?.scope===principalKey?current:null,start,ask,choose,open,stop,handoff,clear};
}
