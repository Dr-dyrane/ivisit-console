import {useEffect,useState} from 'react';

export const TODAY_WINDOW=24*60*60*1000;
export const INVITATION_LIFESPAN={guide:7*TODAY_WINDOW,setup:14*TODAY_WINDOW};
const storage=scope=>JSON.parse(scope)[0]==='demo'?window.sessionStorage:window.localStorage;
const key=(scope,kind)=>'ivisit:today-invitation:v1:'+kind+':'+scope;
export const invitationVisible=(record,kind,now=Date.now())=>!record||(now<(record.firstSeen??now)+INVITATION_LIFESPAN[kind]&&now>=(record.snoozedUntil||0));

export function snoozeTodayInvitation(record,now=Date.now()){
 const {dismissed,...rest}=record||{};
 return {...rest,firstSeen:record?.firstSeen??now,snoozedUntil:now+TODAY_WINDOW};
}

// Retain confirmed requirement states across transient query/loading states.
// A genuinely new requirement can renew the setup campaign, but never overrides
// a 24-hour snooze. Completing a step is not a reason to start a new campaign.
export function reconcileSetupInvitation(record,requirements,now=Date.now()){
 if(!requirements)return record;
 const previous=record?.requirements;
 const merged={...previous,...requirements};
 const renewed=Boolean(previous&&Object.entries(requirements).some(([id,state])=>state==='todo'&&previous[id]!=='todo'));
 if(previous&&JSON.stringify(merged)===JSON.stringify(previous))return record;
 return {...record,firstSeen:renewed?now:record?.firstSeen??now,requirements:merged};
}

export function readInvitation(scope,kind){
 if(!scope)return null;
 try{
  const record=JSON.parse(storage(scope).getItem(key(scope,kind)));
  if(!record||!Number.isFinite(record.firstSeen))return null;
  // Earlier preview cards had a persistent X, with no dismissal timestamp.
  // Restore their normal lifecycle without affecting guide completion/opt-out.
  if(record.dismissed){const {dismissed,...rest}=record;return {...rest,snoozedUntil:Math.max(record.snoozedUntil||0,record.firstSeen+TODAY_WINDOW)};}
  return record;
 }catch{return null;}
}
const INVITATION_CHANGE='ivisit-today-invitation-change';
export function writeInvitation(scope,kind,record){
 if(scope){
  try{storage(scope).setItem(key(scope,kind),JSON.stringify(record));}catch{}
  // The guide sheet and Today deck may be mounted together. A same-tab
  // explicit defer must hide that invitation immediately without remounting.
  window.dispatchEvent(new CustomEvent(INVITATION_CHANGE,{detail:{scope,kind,record}}));
 }
}
export function deferTodayInvitation(scope,kind,now=Date.now()){
 if(scope)writeInvitation(scope,kind,snoozeTodayInvitation(readInvitation(scope,kind),now));
}
export function useTodayInvitation(scope,kind,eligible,requirements=null){
 const [saved,setSaved]=useState(()=>({scope,record:readInvitation(scope,kind)}));
 const record=saved.scope===scope?saved.record:readInvitation(scope,kind);
 const [now,setNow]=useState(Date.now);
 const requirementsKey=requirements?JSON.stringify(requirements):null;
 useEffect(()=>{
  const sync=event=>{
   const update=event.detail;
   if(update?.scope===scope&&update.kind===kind){setSaved({scope,record:update.record});setNow(Date.now());}
  };
  window.addEventListener(INVITATION_CHANGE,sync);
  return()=>window.removeEventListener(INVITATION_CHANGE,sync);
 },[scope,kind]);
 const update=next=>{writeInvitation(scope,kind,next);setSaved({scope,record:next});setNow(Date.now());};
 useEffect(()=>{
  if(!scope)return;
  const timestamp=Date.now();
  const known=requirementsKey?JSON.parse(requirementsKey):null;
  let next=record;
  if(!next&&eligible)next={firstSeen:timestamp};
  if(next&&kind==='setup'&&known)next=reconcileSetupInvitation(next,known,timestamp);
  if(next&&next!==record){writeInvitation(scope,kind,next);setSaved({scope,record:next});}
  if(!eligible)return;
  const refresh=()=>setNow(Date.now());
  const deadlines=[next?.snoozedUntil,next?.firstSeen+INVITATION_LIFESPAN[kind]].filter(t=>Number.isFinite(t)&&t>timestamp);
  const timer=deadlines.length?setTimeout(refresh,Math.min(...deadlines)-timestamp):null;
  const interval=setInterval(refresh,60*1000);
  window.addEventListener('focus',refresh);
  document.addEventListener('visibilitychange',refresh);
  return()=>{if(timer!==null)clearTimeout(timer);clearInterval(interval);window.removeEventListener('focus',refresh);document.removeEventListener('visibilitychange',refresh);};
 },[scope,kind,eligible,record,requirementsKey]);
 const snooze=()=>update(snoozeTodayInvitation(record));
 return {visible:Boolean(scope&&eligible&&invitationVisible(record,kind,now)),snooze,dismiss:snooze};
}
