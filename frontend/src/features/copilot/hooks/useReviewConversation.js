import {useCallback,useEffect,useRef,useState} from 'react';
import {resolveReviewIntent,buildReviewAnswer} from '../requestConversation';
import {getReviewRequestEvidence} from '../../../services/emergencyService';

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

export function useReviewConversation({principalKey,profile,orgId,canNavigate,navigateRecord,navigateQueue}){
  const [current,setCurrent]=useState(null);
  const state=useRef(null),pending=useRef(null),scope=useRef(principalKey);
  scope.current=principalKey;
  const update=useCallback(next=>{state.current=next;setCurrent(next);},[]);
  const clear=useCallback(()=>{pending.current?.abort();pending.current=null;update(null);},[update]);
  useEffect(()=>{clear();return ()=>pending.current?.abort();},[principalKey,clear]);
  const run=useCallback(async(question,intent,seed=state.current)=>{
    if(!seed||seed.scope!==scope.current||pending.current)return false;
    if(!intent)return false;
    const append=(answer,extra={})=>update({...seed,...extra,pending:false,turns:[...seed.turns,{question,answer,observedAt:extra.evidence?.observedAt}].slice(-8)});
    if(intent.action==='clarify'){append({title:'Which group?',body:'Do you mean requests or approvals?',choices:intent.choices},{clarification:intent.next});return true;}
    if(intent.action==='unresolved'){append({title:'Choose a group',body:'Review Today again to establish the current queue.'});return true;}
    const controller=new AbortController();pending.current=controller;update({...seed,pending:true});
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
  const start=useCallback((proposal,question)=>{
    const seed=todayReviewSeed(proposal);if(!seed)return false;
    const intent=resolveReviewIntent(question,seed);if(!intent)return false;
    const scoped={...seed,scope:principalKey};update(scoped);void run(question,intent,scoped);return true;
  },[principalKey,update,run]);
  const ask=useCallback(question=>{const intent=resolveReviewIntent(question,state.current);if(!intent)return false;void run(question,intent);return true;},[run]);
  const choose=useCallback(group=>{const next=state.current?.clarification;if(next)void run(group,{...next,group});},[run]);
  const open=useCallback(id=>{
    const seed=state.current, index=seed?.visibleIds?.indexOf(id);
    if(index>=0)void run('Open request',{action:'open',group:'requests',index});
  },[run]);
  const stop=useCallback(()=>{pending.current?.abort();pending.current=null;if(state.current)update({...state.current,pending:false});},[update]);
  const handoff=useCallback(group=>{const path=group==='requests'?'/emergencies':'/verification';if(canNavigate(path))navigateQueue(path);},[canNavigate,navigateQueue]);
  return {review:current?.scope===principalKey?current:null,start,ask,choose,open,stop,handoff,clear};
}
