import {useEffect,useLayoutEffect,useRef,useState} from 'react';

const fallback='On-device dictation is unavailable. Use your keyboard or type instead.';
const errors={
  'not-allowed':'Microphone access is off. You can type instead.',
  'audio-capture':'No microphone is available. You can type instead.',
  'no-speech':'No speech detected. Try again or type.',
  'service-not-allowed':fallback,
  'language-not-supported':fallback,
};
const getRecognizer=()=>typeof window==='undefined'?null:window.SpeechRecognition||window.webkitSpeechRecognition;

/** Audio stays on the device. Never fall back to browser cloud recognition. */
export function useIviVoiceInput({disabled,scope,onText}){
  const [state,setState]=useState('idle'),[message,setMessage]=useState('');
  const active=useRef(null),latest=useRef({disabled,scope,onText});
  latest.current={disabled,scope,onText};
  const finish=(item,note='',abort=false)=>{
    if(active.current!==item)return;
    active.current=null;clearTimeout(item.timer);
    const engine=item.engine;
    if(engine){engine.onresult=engine.onerror=engine.onend=engine.onstart=null;if(abort){try{engine.abort();}catch{}}}
    setState('idle');setMessage(note);
  };
  const stop=()=>{if(active.current)finish(active.current,'',true);};
  // Abort before paint when a composer loses authority or switches identity.
  useLayoutEffect(()=>{setMessage('');setState('idle');stop();return ()=>{
    const item=active.current;if(!item)return;
    active.current=null;clearTimeout(item.timer);
    if(item.engine){item.engine.onresult=item.engine.onerror=item.engine.onend=item.engine.onstart=null;try{item.engine.abort();}catch{}}
  };},[disabled,scope]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(()=>{
    const hidden=()=>{if(document.hidden)stop();};
    const leave=()=>stop();
    document.addEventListener('visibilitychange',hidden);window.addEventListener('pagehide',leave);window.addEventListener('blur',leave);window.addEventListener('ivi-voice-stop',leave);
    return ()=>{document.removeEventListener('visibilitychange',hidden);window.removeEventListener('pagehide',leave);window.removeEventListener('blur',leave);window.removeEventListener('ivi-voice-stop',leave);};
  },[]); // eslint-disable-line react-hooks/exhaustive-deps
  const toggle=async()=>{
    if(disabled)return;
    if(active.current){stop();return;}
    setMessage('');
    const Recognizer=getRecognizer();
    if(typeof Recognizer!=='function'||typeof Recognizer.available!=='function'||!window.isSecureContext){setMessage(fallback);return;}
    const item={scope,engine:null,timer:null};active.current=item;setState('checking');
    const current=()=>active.current===item&&!latest.current.disabled&&latest.current.scope===item.scope&&!document.hidden;
    item.timer=setTimeout(()=>finish(item,'Voice input ended. Try again or type.',true),20000);
    try{
      const engine=new Recognizer();item.engine=engine;
      if(!('processLocally' in engine)){finish(item,fallback);return;}
      engine.processLocally=true;
      if(engine.processLocally!==true){finish(item,fallback);return;}
      engine.lang=document.documentElement.lang||navigator.language||'en-US';
      engine.continuous=false;engine.interimResults=false;engine.maxAlternatives=1;
      if(await Recognizer.available({langs:[engine.lang],processLocally:true})!=='available'){
        if(current())finish(item,fallback);return;
      }
      if(!current())return;
      engine.onstart=()=>{if(current())setState('listening');};
      engine.onresult=event=>{
        if(!current())return;
        const chunks=[];
        for(let i=event.resultIndex||0;i<(event.results?.length||0);i++){
          const result=event.results[i];if(result.isFinal&&typeof result[0]?.transcript==='string')chunks.push(result[0].transcript);
        }
        const text=chunks.join(' ').trim();
        if(!text)return;
        finish(item,'',true);latest.current.onText(text);
      };
      engine.onerror=event=>{if(current())finish(item,errors[event.error]||'Voice input failed. You can type instead.',true);};
      engine.onend=()=>{if(current())finish(item);};
      engine.start();
    }catch{if(current())finish(item,fallback,true);}
  };
  return {state,message,toggle,stop};
}
