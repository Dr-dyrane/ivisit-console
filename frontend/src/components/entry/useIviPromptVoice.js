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
const unavailable='Ivi voice is unavailable. Continue using the visible prompts.';
export function iviPromptClip(prompt){return Object.prototype.hasOwnProperty.call(narration,prompt)?`/ivi-narration/${narration[prompt]}.m4a`:null;}

// Kelvin-style prepared, local narration. Only allowlisted public prompt clips
// play; form values, personal subtitles and credential screens never speak.
export function useIviPromptVoice({scope,promptKey,prompt,blocked,autoEntry=false}){
  const [enabled,setEnabled]=useState(false),[speaking,setSpeaking]=useState(false),[message,setMessage]=useState('');
  const on=useRef(false),current=useRef(null),seen=useRef(new Set());
  const stop=()=>{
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
      const media=new window.Audio(clip);media.preload='none';media.volume=.88;media.loop=false;
      const item={media,clip:narration[text],timer:null};current.current=item;
      const settle=note=>{if(current.current!==item)return;current.current=null;clearTimeout(item.timer);media.onended=media.onerror=media.onplaying=media.onpause=media.onwaiting=null;setSpeaking(false);if(note){try{media.pause();}catch{}setMessage(note);end();}};
      media.onplaying=()=>{if(current.current===item)setSpeaking(true);};
      media.onpause=media.onwaiting=()=>{if(current.current===item)setSpeaking(false);};
      media.onended=()=>settle('');media.onerror=()=>settle(unavailable);
      item.timer=setTimeout(()=>{if(current.current===item){end();setMessage('Voice playback ended.');}},45000);
      seen.current.add(key);setMessage('');
      const playing=media.play();playing?.catch?.(()=>settle(unavailable));return true;
    }catch{stop();setSpeaking(false);setMessage(unavailable);return false;}
  };
  const toggle=()=>{
    if(on.current){setIviVoiceMuted(true);end();setMessage('');return;}
    if(blocked||!prompt)return;
    setIviVoiceMuted(false);on.current=true;seen.current.clear();
    if(speak(prompt,promptKey))setEnabled(true);else end();
  };
  useLayoutEffect(()=>{end();seen.current.clear();setMessage('');return ()=>{on.current=false;stop();};},[scope]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(()=>{
    if(blocked){end();return;}
    // A real in-app Register gesture can carry the one-shot greeting into
    // the new screen. Playback still goes through browser media policy.
    if(autoEntry&&!on.current&&prompt&&consumeIviVoiceEntry()){on.current=true;seen.current.clear();if(speak(prompt,promptKey))setEnabled(true);else end();return;}
    if(!on.current||!enabled)return;
    if(seen.current.has(promptKey)){stop();setSpeaking(false);return;}
    if(!prompt){stop();setSpeaking(false);return;}
    if(!speak(prompt,promptKey))end();
  },[promptKey,blocked,autoEntry]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{
    const hide=()=>{if(document.hidden)end();};
    document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',end);window.addEventListener('blur',end);window.addEventListener('ivi-voice-stop',end);
    return ()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',end);window.removeEventListener('blur',end);window.removeEventListener('ivi-voice-stop',end);};
  },[]); // eslint-disable-line react-hooks/exhaustive-deps
  const sampleAmplitude=useRef(()=>{const item=current.current;return item?iviVoiceAmplitude(item.clip,item.media.currentTime):0;}).current;
  return {enabled,speaking,message,toggle,sampleAmplitude};
}
