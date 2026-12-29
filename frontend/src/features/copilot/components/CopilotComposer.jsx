import React, { useCallback, useLayoutEffect, useRef, useState, useId } from 'react';
import { ArrowUp } from 'lucide-react';

const LIMIT = 160;

export const CopilotComposer = ({ onAsk, disabled = false }) => {
  const inputId=useId(), remainingId=inputId+'-remaining';
  const [question, setQuestion] = useState('');
  const [expanded, setExpanded] = useState(false);
  const textarea = useRef(null);
  const remaining = LIMIT - question.length;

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
        {remaining <= 20 && <p id={remainingId} className="pl-3 pb-1 text-xs text-muted-foreground" role="status">
          {remaining === 0 ? '160 character limit reached' : remaining+' characters left'}
        </p>}
      </div>
      <button type="submit" disabled={disabled || !question.trim()} aria-label="Send message"
        className="shrink-0 rounded-pill w-11 h-11 flex items-center justify-center bg-foreground text-background disabled:opacity-40">
        <ArrowUp size={20}/>
      </button>
    </form>
  );
};
