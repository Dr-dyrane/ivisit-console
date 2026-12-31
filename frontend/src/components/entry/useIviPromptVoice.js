import {useEffect,useLayoutEffect,useRef,useState} from 'react';
import {prepareLocalUtterance,localVoiceUnavailable} from '../../features/copilot/hooks/useIviVoiceConversation';

// Explicit opt-in only, private in-memory state. Text is a caller-supplied
// static prompt, never a form value, account detail, evidence or credential.
export function useIviPromptVoice({scope,promptKey,prompt,blocked}){
  const [enabled,setEnabled]=useState(false),[speaking,setSpeaking]=useState(false),[message,setMessage]=useState('');
  const on=useRef(false),current=useRef(null),seen=useRef(new Set());
  const stop=()=>{
    const item=current.current;if(!item)return;
    current.current=null;clearTimeout(item.timer);item.utterance.onend=item.utterance.onerror=null;
    try{item.synth.cancel();}catch{}
  };
  const end=()=>{on.current=false;stop();setSpeaking(false);setEnabled(false);};
  const speak=(text,key)=>{
    if(!text||blocked||document.hidden)return false;
    stop();setSpeaking(false);
    try{
      const prepared=prepareLocalUtterance(text);
      if(!prepared){setMessage(localVoiceUnavailable);return false;}
      const item={...prepared,timer:null};current.current=item;
      const settle=note=>{if(current.current!==item)return;current.current=null;clearTimeout(item.timer);item.utterance.onend=item.utterance.onerror=null;setSpeaking(false);if(note){setMessage(note);end();}};
      item.utterance.onend=()=>settle('');item.utterance.onerror=()=>settle(localVoiceUnavailable);
      item.timer=setTimeout(()=>{if(current.current===item){end();setMessage('Voice playback ended.');}},45000);
      seen.current.add(key);setMessage('');setSpeaking(true);item.synth.speak(item.utterance);return true;
    }catch{stop();setSpeaking(false);setMessage(localVoiceUnavailable);return false;}
  };
  const toggle=()=>{
    if(on.current){end();setMessage('');return;}
    // This call is inside the genuine click so browser user-activation rules
    // govern the first prompt. No autoplay is attempted on mount or resume.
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
    document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',end);window.addEventListener('blur',end);
    return ()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',end);window.removeEventListener('blur',end);};
  },[]); // eslint-disable-line react-hooks/exhaustive-deps
  return {enabled,speaking,message,toggle};
}
