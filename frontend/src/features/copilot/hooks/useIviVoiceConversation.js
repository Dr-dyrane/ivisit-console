import {useEffect,useLayoutEffect,useRef,useState} from 'react';

export const localVoiceUnavailable='No local speaking voice is available. Replies stay on screen.';
const unavailable=localVoiceUnavailable;
export const privateVoiceReply='Your response is ready. Review the details on screen.';

export function findLocalVoice(synth,lang){
  const language=String(lang||'en-US').toLowerCase(),family=language.split('-')[0];
  const voices=Array.from(synth?.getVoices?.()||[]).filter(voice=>voice.localService===true);
  // These are existing local system voice options, never a named-person imitation.
  // Prefer known conversational female presets; do not choose novelty voices.
  if(family==='en'){
    const english=voices.filter(voice=>voice.lang?.toLowerCase().split('-')[0]==='en');
    const preferred=['Shelley','Flo','Sandy','Tessa','Karen','Moira','Samantha'];
    // Exact device preference follows after an actual audition; ranking is a
    // default, not a guarantee of how voices sound on every browser/device.
    for(const name of preferred){
      const matches=english.filter(voice=>voice.name===name||voice.name?.startsWith(name+' ('));
      const voice=matches.find(item=>item.lang?.toLowerCase()===language)||matches[0];
      if(voice)return voice;
    }
  }
  return voices.find(voice=>voice.lang?.toLowerCase()===language&&voice.default)||voices.find(voice=>voice.lang?.toLowerCase()===language)||
    voices.find(voice=>voice.lang?.toLowerCase().split('-')[0]===family&&voice.default)||voices.find(voice=>voice.lang?.toLowerCase().split('-')[0]===family)||null;
}

export function prepareLocalUtterance(text){
  const synth=window.speechSynthesis,voice=findLocalVoice(synth,document.documentElement.lang);
  if(!voice||typeof window.SpeechSynthesisUtterance!=='function'||!synth?.speak||synth.speaking||synth.pending||synth.paused)return null;
  const utterance=new window.SpeechSynthesisUtterance(String(text).slice(0,1000));
  utterance.voice=voice;utterance.lang=voice.lang;utterance.rate=.87;utterance.pitch=1.03;utterance.volume=.82;
  return utterance.voice?.localService===true?{synth,utterance}:null;
}

// Local, user-enabled, turn-by-turn speech. The only entry to playback is an
// explicit composer submission followed by that turn's reply. No raw record
// text or arbitrary transcript ever enters this hook from operational screens.
export function useIviVoiceConversation({scope,reply,inputIdle,disabled}){
  const [enabled,setEnabled]=useState(false),[speaking,setSpeaking]=useState(false),[message,setMessage]=useState('');
  const pending=useRef(null),active=useRef(null),currentMode=useRef(false);
  const stopActive=()=>{
    const item=active.current;if(!item)return;
    active.current=null;clearTimeout(item.timer);item.utterance.onend=item.utterance.onerror=null;
    try{item.synth.cancel();}catch{}
  };
  const interrupt=()=>{pending.current=null;stopActive();setSpeaking(false);};
  const end=()=>{currentMode.current=false;interrupt();setEnabled(false);setMessage('');};
  const toggle=()=>{
    if(currentMode.current){end();return;}
    pending.current=null;setMessage('');currentMode.current=true;setEnabled(true);
    // Query only the local voice list, without an audio or microphone request.
    try{if(!findLocalVoice(window.speechSynthesis,document.documentElement.lang))setMessage(unavailable);}catch{setMessage(unavailable);}
  };
  const expectReply=()=>{
    stopActive();setSpeaking(false);setMessage('');
    pending.current=currentMode.current?{scope,previous:reply?.key}:null;
  };
  useLayoutEffect(()=>{end();return ()=>{currentMode.current=false;pending.current=null;stopActive();};},[scope]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{
    const hide=()=>{if(document.hidden)end();};
    document.addEventListener('visibilitychange',hide);window.addEventListener('pagehide',end);window.addEventListener('blur',end);window.addEventListener('ivi-voice-stop',end);
    return ()=>{document.removeEventListener('visibilitychange',hide);window.removeEventListener('pagehide',end);window.removeEventListener('blur',end);window.removeEventListener('ivi-voice-stop',end);};
  },[]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{
    const expected=pending.current;
    if(!enabled||!currentMode.current||!expected||expected.scope!==scope||!inputIdle||disabled||reply?.pending||reply?.key==null||reply?.key===expected.previous||!reply?.text||document.hidden)return;
    pending.current=null;
    try{
      const prepared=prepareLocalUtterance(reply.text);
      if(!prepared){setMessage(unavailable);return;}
      const {synth,utterance}=prepared;
      const item={synth,utterance,timer:null};active.current=item;
      const settle=note=>{if(active.current!==item)return;active.current=null;clearTimeout(item.timer);utterance.onend=utterance.onerror=null;setSpeaking(false);setMessage(note);};
      utterance.onend=()=>settle('');utterance.onerror=()=>settle('Voice playback is unavailable. Replies stay on screen.');
      item.timer=setTimeout(()=>{if(active.current===item){interrupt();setMessage('Voice playback ended.');}},60000);
      setSpeaking(true);synth.speak(utterance);
    }catch{stopActive();setSpeaking(false);setMessage(unavailable);}
  },[enabled,scope,reply?.key,reply?.text,reply?.pending,inputIdle,disabled]); // eslint-disable-line react-hooks/exhaustive-deps
  return {enabled,speaking,message,toggle,end,interrupt,expectReply};
}
