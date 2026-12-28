import React,{useState} from 'react';
import {ArrowUp} from 'lucide-react';

// Ephemeral local composer. The owner dispatches a bounded intent; never send
// the draft to telemetry, a model, storage, or a mutation receiver.
export const CopilotComposer=({onAsk,disabled=false})=>{
  const [question,setQuestion]=useState('');
  const submit=event=>{
    event.preventDefault();
    if(disabled||!question.trim())return;
    const intent=question.trim();
    setQuestion('');
    event.currentTarget.querySelector('input')?.blur();
    onAsk(intent);
  };
  return <form data-copilot-composer onSubmit={submit} className="surface-card rounded-pill p-1.5 flex items-center gap-2">
    <label htmlFor="copilot-question" className="sr-only">Ask a question</label>
    <input id="copilot-question" value={question} onChange={event=>setQuestion(event.target.value)} maxLength={160} autoComplete="off" enterKeyHint="send" disabled={disabled} className="min-w-0 flex-1 min-h-[44px] bg-transparent px-3 text-base rounded-pill focus-visible:bg-foreground/5" placeholder="Ask Copilot…"/>
    <button type="submit" disabled={disabled||!question.trim()} aria-label="Find guidance" className="shrink-0 rounded-pill min-w-[44px] h-11 flex items-center justify-center bg-foreground text-background disabled:opacity-40"><ArrowUp size={20}/></button>
  </form>;
};
