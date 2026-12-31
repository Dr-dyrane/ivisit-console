import React, { useCallback, useEffect, useLayoutEffect, useRef, useState, useId } from 'react';
import { ArrowUp, Mic, Square, Headphones } from 'lucide-react';
import {useAuth} from '../../../contexts/AuthContext';
import {iviSessionScope} from '../iviSessionMemory';
import {useIviVoiceInput} from '../hooks/useIviVoiceInput';
import {useIviVoiceConversation} from '../hooks/useIviVoiceConversation';
import {toast} from 'sonner';
import {ActionTooltip} from '../../../components/ui/ActionTooltip';

const LIMIT = 160;

export const CopilotComposer = ({ onAsk, disabled = false, voiceReply }) => {
  const inputId=useId(), remainingId=inputId+'-remaining';
  const [question, setQuestion] = useState('');
  const [expanded, setExpanded] = useState(false);
  const textarea = useRef(null);
  const auth=useAuth();
  const scope=iviSessionScope(auth);
  const voice=useIviVoiceInput({disabled,scope,onText:text=>{
    setQuestion(previous=>[previous,text].filter(Boolean).join(' ').slice(0,LIMIT));
    textarea.current?.focus({preventScroll:true});
  }});
  const conversation=useIviVoiceConversation({scope,reply:voiceReply,inputIdle:voice.state==='idle',disabled});
  const toggleConversation=()=>{voice.stop();conversation.toggle();};
  const toggleMic=()=>{conversation.interrupt();void voice.toggle();};
  useLayoutEffect(()=>setQuestion(''),[scope]);
  const remaining = LIMIT - question.length;
  useEffect(()=>{if(voice.message)toast.info(voice.message,{id:'ivi-voice-input',duration:3000});},[voice.message]);
  useEffect(()=>{if(conversation.message)toast.info(conversation.message,{id:'ivi-voice-output',duration:3000});},[conversation.message]);

  const resize = useCallback(() => {
    const node = textarea.current;
    if(!node)return;
    node.style.height = 'auto';
    const height = node.scrollHeight;
    node.style.height = Math.min(height, 132) + 'px';
    setExpanded(height > 44);
  }, []);
  useLayoutEffect(resize, [question, resize]);
  useLayoutEffect(() => {
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(resize);
    observer.observe(textarea.current);
    return () => observer.disconnect();
  }, [resize]);

  const submit = event => {
    event.preventDefault();
    if (disabled || !question.trim()) return;
    const intent = question.trim();
    voice.stop();
    conversation.expectReply();
    setQuestion('');
    textarea.current.blur();
    onAsk(intent);
  };

  return (
    <form data-copilot-composer onSubmit={submit}
      className={`surface-card p-1.5 flex items-end gap-2 motion-safe:transition-[border-radius,box-shadow] focus-within:bg-foreground/[0.06] focus-within:shadow-md ${expanded ? 'rounded-card' : 'rounded-pill'}`}>
      <label htmlFor={inputId} className="sr-only">Ask a question</label>
      <div className="min-w-0 flex-1">
        <textarea ref={textarea} id={inputId} value={question} onChange={event=>setQuestion(event.target.value)}
          maxLength={LIMIT} rows={1} autoComplete="off" enterKeyHint="enter" disabled={disabled}
          aria-describedby={remaining <= 20 ? remainingId : undefined}
          onKeyDown={event=>{
            if (event.key !== 'Enter' || event.shiftKey || event.nativeEvent.isComposing) return;
            if (window.matchMedia?.('(pointer: coarse)').matches) return;
            event.preventDefault();
            event.currentTarget.form?.requestSubmit();
          }}
          className="block w-full min-h-[44px] max-h-[132px] resize-none overflow-y-auto bg-transparent pl-3 pr-2 py-2.5 text-base leading-6 focus:outline-none focus-visible:ring-0"
          placeholder="Ask Ivi…"/>
        {conversation.enabled&&<p role="status" className="sr-only">{conversation.speaking?'Ivi is speaking. Tap the mic to interrupt.':'Voice conversation · review and send each turn.'}</p>}
        {conversation.message&&<p role="status" className="sr-only">{conversation.message}</p>}
        {voice.message&&<p role="status" className="sr-only">{voice.message}</p>}
        {voice.state!=='idle'&&<p role="status" className="sr-only">{voice.state==='listening'?'Listening on this device…':'Checking on-device voice input…'}</p>}
        {remaining <= 20 && <p id={remainingId} className="pl-3 pb-1 text-xs text-muted-foreground" role="status">
          {remaining === 0 ? '160 character limit reached' : remaining+' characters left'}
        </p>}
      </div>
      {voiceReply!==undefined&&<ActionTooltip label={conversation.enabled?'End voice conversation':'Start voice conversation'}><button type="button" aria-label={conversation.enabled?'End voice conversation':'Start voice conversation'} aria-pressed={conversation.enabled} disabled={disabled&&!conversation.enabled} onClick={toggleConversation}
        className={`shrink-0 rounded-pill w-11 h-11 flex items-center justify-center disabled:opacity-40 ${conversation.enabled?'bg-foreground text-background':'text-foreground hover:bg-foreground/10'}`}><Headphones size={20} aria-hidden="true"/></button></ActionTooltip>}
      <ActionTooltip label={voice.state!=='idle'?'Stop dictation':conversation.speaking?'Interrupt Ivi and dictate':'Dictate question'}><button type="button" disabled={disabled} aria-label={voice.state==='idle'?(conversation.speaking?'Interrupt Ivi and dictate':'Dictate question'):'Stop dictation'} aria-pressed={voice.state!=='idle'} onClick={toggleMic}
        className="shrink-0 rounded-pill w-11 h-11 flex items-center justify-center text-foreground hover:bg-foreground/10 disabled:opacity-40">
        {voice.state==='idle'?<Mic size={20} aria-hidden="true"/>:<Square size={18} aria-hidden="true"/>}
      </button></ActionTooltip>
      <button type="submit" disabled={disabled || !question.trim()} aria-label="Send message"
        className="shrink-0 rounded-pill w-11 h-11 flex items-center justify-center bg-foreground text-background disabled:opacity-40">
        <ArrowUp size={20}/>
      </button>
    </form>
  );
};
