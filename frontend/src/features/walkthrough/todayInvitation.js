import {useEffect,useState} from 'react';

const DAY=24*60*60*1000;
export const INVITATION_LIFESPAN={guide:7*DAY,setup:14*DAY};
const storage=scope=>JSON.parse(scope)[0]==='demo'?window.sessionStorage:window.localStorage;
const key=(scope,kind)=>'ivisit:today-invitation:v1:'+kind+':'+scope;
export const invitationVisible=(record,kind,now=Date.now())=>!record||(!record.dismissed&&now<(record.firstSeen??now)+INVITATION_LIFESPAN[kind]&&now>=(record.snoozedUntil||0));
export function readInvitation(scope,kind){
 if(!scope)return null;
 try{
  const record=JSON.parse(storage(scope).getItem(key(scope,kind)));
  return record&&Number.isFinite(record.firstSeen)?record:null;
 }catch{return null;}
}
export function writeInvitation(scope,kind,record){
 if(scope)try{storage(scope).setItem(key(scope,kind),JSON.stringify(record));}catch{}
}
export function useTodayInvitation(scope,kind,eligible){
 const [saved,setSaved]=useState(()=>({scope,record:readInvitation(scope,kind)}));
 const record=saved.scope===scope?saved.record:readInvitation(scope,kind);
 const [now,setNow]=useState(Date.now);
 const update=next=>{writeInvitation(scope,kind,next);setSaved({scope,record:next});setNow(Date.now());};
 useEffect(()=>{
  if(!scope||!eligible)return;
  if(!record){const first={firstSeen:Date.now()};writeInvitation(scope,kind,first);setSaved({scope,record:first});}
  const t=setInterval(()=>setNow(Date.now()),60*1000);
  return()=>clearInterval(t);
 },[scope,kind,eligible,record]);
 return {
  visible:Boolean(scope&&eligible&&invitationVisible(record,kind,now)),
  snooze:()=>update({...record,firstSeen:record?.firstSeen??Date.now(),snoozedUntil:Date.now()+DAY}),
  dismiss:()=>update({...record,firstSeen:record?.firstSeen??Date.now(),dismissed:true}),
 };
}
