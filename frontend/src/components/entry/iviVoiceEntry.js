// One in-memory gesture handoff; never persisted as an autoplay grant. A
// direct URL, reload, browser return, or ordinary rerender cannot replay it.
let pendingEntry=0, mutedInTab=false;
const MUTE_KEY='ivisit.ivi.onboarding.voice-muted.v1';
const isMuted=()=>{try{return mutedInTab||window.sessionStorage.getItem(MUTE_KEY)==='1';}catch{return mutedInTab;}};
export function setIviVoiceMuted(muted){
  mutedInTab=Boolean(muted);if(mutedInTab)pendingEntry=0;
  try{if(mutedInTab)window.sessionStorage.setItem(MUTE_KEY,'1');else window.sessionStorage.removeItem(MUTE_KEY);}catch{}
}
export function armIviVoiceEntry(event){
  if(!event?.isTrusted||event.defaultPrevented||event.button!==0||event.metaKey||event.ctrlKey||event.altKey||event.shiftKey||isMuted())return;
  pendingEntry=Date.now();
}
export function consumeIviVoiceEntry(){
  const entered=pendingEntry;pendingEntry=0;
  return Boolean(entered&&Date.now()-entered<10000&&!isMuted());
}
