import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import narration from './iviOnboardingNarration.json';
import envelopes from './iviNarrationEnvelopes.json';
import {consumeIviVoiceEntry,setIviVoiceMuted} from './iviVoiceEntry';

export function iviVoiceAmplitude(clip,time){
  const values=envelopes.clips[clip];
  if(!values||!Number.isFinite(time)||time<0)return 0;
  const position=time/envelopes.step, index=Math.floor(position), fraction=position-index;
  return ((values[index]||0)*(1-fraction)+(values[index+1]||0)*fraction)/100;
}
const welcome='Hi, I’m Ivi. What’s your name?';
const arrivalClip='/ivi-narration/arrival.m4a';
export const IVI_STEP_SETTLE_MS=700;
const unavailable='Ivi voice is unavailable. Continue using the visible prompts.';
export function iviPromptClip(prompt){return Object.prototype.hasOwnProperty.call(narration,prompt)?`/ivi-narration/${narration[prompt]}.m4a`:null;}

// Kelvin-style prepared, local narration. Only allowlisted public prompt clips
// play; form values, personal subtitles and credential screens never speak.
export function useIviPromptVoice({scope,promptKey,prompt,blocked,autoEntry=false}){
  const [enabled,setEnabled]=useState(false),[speaking,setSpeaking]=useState(false),[message,setMessage]=useState('');
  const on=useRef(false),current=useRef(null),seen=useRef(new Set()),arrivalPlayed=useRef(false),pending=useRef(null);
  const stop=()=>{
    if(pending.current!==null){clearTimeout(pending.current);pending.current=null;}
    const item=current.current;if(!item)return;
    current.current=null;clearTimeout(item.timer);item.media.onended=item.media.onerror=item.media.onplaying=item.media.onpause=item.media.onwaiting=null;
    try{item.media.pause();item.media.currentTime=0;}catch{}
  };
  const end=()=>{on.current=false;stop();setSpeaking(false);setEnabled(false);};
  const speak=(text,key)=>{
    if(!text||blocked||document.hidden)return false;
    stop();setSpeaking(false);
    try{
      const clip=iviPromptClip(text);
      if(!clip||typeof window.Audio!=='function'){setMessage(unavailable);return false;}
      const arrival=text===welcome&&!arrivalPlayed.current;
      const media=new window.Audio(arrival?arrivalClip:clip);media.preload='auto';media.volume=.88;media.loop=false;
      const item={media,clip:arrival?null:narration[text],timer:null};current.current=item;
      const settle=note=>{if(current.current!==item)return;current.current=null;clearTimeout(item.timer);media.onended=media.onerror=media.onplaying=media.onpause=media.onwaiting=null;setSpeaking(false);if(note){try{media.pause();}catch{}setMessage(note);end();}};
      const play=()=>{try{media.play()?.catch?.(()=>settle(unavailable));}catch{settle(unavailable);}};
      const beginVoice=()=>{
        if(current.current!==item||!on.current||document.hidden)return;
        item.clip=narration[text];
        media.src=clip;
        media.onended=()=>settle('');
        media.onerror=()=>settle(unavailable);
        play();
      };
      media.onplaying=()=>{if(current.current===item){if(item.clip)setSpeaking(true);else arrivalPlayed.current=true;}};
      media.onpause=media.onwaiting=()=>{if(current.current===item)setSpeaking(false);};
      // Same media element preserves its playback permission. The cue ends
      // entirely before the greeting’s existing 200ms of leading silence.
      media.onended=()=>{if(current.current!==item)return;if(arrival){beginVoice();}else settle('');};
      media.onerror=()=>settle(unavailable);
      item.timer=setTimeout(()=>{if(current.current===item){end();setMessage('Voice playback ended.');}},45000);
      seen.current.add(key);setMessage('');
      play();return true;
    }catch{stop();setSpeaking(false);setMessage(unavailable);return false;}
  };
  const toggle=()=>{
    if(on.current){setIviVoiceMuted(true);end();setMessage('');return;}
    if(blocked||!prompt)return;
    setIviVoiceMuted(false);on.current=true;seen.current.clear();
    if(speak(prompt,promptKey))setEnabled(true);else end();
  };
  useLayoutEffect(()=>{end();seen.current.clear();arrivalPlayed.current=false;setMessage('');return ()=>{on.current=false;stop();};},[scope]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(()=>{
    if(blocked){end();return;}
    // A real in-app Register gesture can carry the one-shot greeting into
    // the new screen. Playback still goes through browser media policy.
    if(autoEntry&&!on.current&&prompt&&consumeIviVoiceEntry()){on.current=true;seen.current.clear();if(speak(prompt,promptKey))setEnabled(true);else end();return;}
    if(!on.current||!enabled)return;
    if(seen.current.has(promptKey)){stop();setSpeaking(false);return;}
    if(!prompt){stop();setSpeaking(false);return;}
    // The new step settles visually before narration starts. Stop the
    // previous question immediately; never allow an old scheduled prompt
    // to follow a new step, a credential screen or an overlay.
    stop();setSpeaking(false);
    pending.current=setTimeout(()=>{
      pending.current=null;
      if(!on.current||document.hidden)return;
      if(!speak(prompt,promptKey))end();
    },IVI_STEP_SETTLE_MS);
    return ()=>{if(pending.current!==null){clearTimeout(pending.current);pending.current=null;}};
  },[promptKey,blocked,autoEntry]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{
    const hide=()=>{if(document.hidden)end();};
    document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',end);window.addEventListener('blur',end);window.addEventListener('ivi-voice-stop',end);
    return ()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',end);window.removeEventListener('blur',end);window.removeEventListener('ivi-voice-stop',end);};
  },[]); // eslint-disable-line react-hooks/exhaustive-deps
  const sampleAmplitude=useRef(()=>{const item=current.current;return item?iviVoiceAmplitude(item.clip,item.media.currentTime):0;}).current;
  return {enabled,speaking,message,toggle,sampleAmplitude};
}
