import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import narration from './iviOnboardingNarration.json';

const unavailable='Ivi voice is unavailable. Continue using the visible prompts.';
export function iviPromptClip(prompt){return Object.prototype.hasOwnProperty.call(narration,prompt)?`/ivi-narration/${narration[prompt]}.m4a`:null;}

// Kelvin-style prepared, local narration. Only allowlisted public prompt clips
// play; form values, personal subtitles and credential screens never speak.
export function useIviPromptVoice({scope,promptKey,prompt,blocked}){
  const [enabled,setEnabled]=useState(false),[speaking,setSpeaking]=useState(false),[message,setMessage]=useState('');
  const on=useRef(false),current=useRef(null),seen=useRef(new Set());
  const stop=()=>{
    const item=current.current;if(!item)return;
    current.current=null;clearTimeout(item.timer);item.media.onended=item.media.onerror=item.media.onplaying=null;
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
      const item={media,timer:null};current.current=item;
      const settle=note=>{if(current.current!==item)return;current.current=null;clearTimeout(item.timer);media.onended=media.onerror=media.onplaying=null;setSpeaking(false);if(note){try{media.pause();}catch{}setMessage(note);end();}};
      media.onplaying=()=>{if(current.current===item)setSpeaking(true);};
      media.onended=()=>settle('');media.onerror=()=>settle(unavailable);
      item.timer=setTimeout(()=>{if(current.current===item){end();setMessage('Voice playback ended.');}},45000);
      seen.current.add(key);setMessage('');
      const playing=media.play();playing?.catch?.(()=>settle(unavailable));return true;
    }catch{stop();setSpeaking(false);setMessage(unavailable);return false;}
  };
  const toggle=()=>{
    if(on.current){end();setMessage('');return;}
    // Immediate playback inside the coral's explicit click, never autoplay.
    if(blocked||!prompt)return;
    on.current=true;seen.current.clear();
    if(speak(prompt,promptKey))setEnabled(true);else end();
  };
  useLayoutEffect(()=>{end();seen.current.clear();setMessage('');return ()=>{on.current=false;stop();};},[scope]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(()=>{
    if(blocked){end();return;}
    if(!on.current||!enabled)return;
    if(seen.current.has(promptKey)){stop();setSpeaking(false);return;}
    if(!prompt){stop();setSpeaking(false);return;}
    if(!speak(prompt,promptKey))end();
  },[promptKey,blocked]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{
    const hide=()=>{if(document.hidden)end();};
    document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',end);window.addEventListener('blur',end);window.addEventListener('ivi-voice-stop',end);
    return ()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',end);window.removeEventListener('blur',end);window.removeEventListener('ivi-voice-stop',end);};
  },[]); // eslint-disable-line react-hooks/exhaustive-deps
  return {enabled,speaking,message,toggle};
}
