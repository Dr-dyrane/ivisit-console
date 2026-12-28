import React,{useState} from 'react';
import {createPortal} from 'react-dom';
import {History,X,ChevronRight,Plus} from 'lucide-react';
import {useWorkflowSheetNavigation} from '../../../components/mobile/canon/WorkflowSheetNavigation';
import {TapButton} from '../../../components/mobile/canon/Tap';
import {useConsoleCopilot} from '../ConsoleCopilotContext';
import {IviMark} from './IviMark';

const control='flex h-11 w-11 shrink-0 items-center justify-center rounded-pill text-foreground hover:bg-foreground/10 focus-visible:bg-foreground/10 disabled:opacity-35';
export const IviHeader=({onClose,onNewChat,disabled=false,newChatDisabled=false,mobile=false})=>{
  const sheet=useWorkflowSheetNavigation();
  const copilot=useConsoleCopilot();
  const [historyOpen,setHistoryOpen]=useState(false);
  const [selected,setSelected]=useState(null);
  const [showAll,setShowAll]=useState(false);
  const [clearRequested,setClearRequested]=useState(false);
  const close=onClose||sheet?.onClose;
  const blocked=disabled||sheet?.closeDisabled;
  const history=copilot.sessionThreads||[];
  const visible=showAll?history:history.slice(0,4);
  const header=<header data-ivi-header data-ivi-history-open={historyOpen&&!copilot.discardRequested?true:undefined} data-workflow-sheet-header={mobile?true:undefined} className="relative space-y-2">
    <div className="flex min-h-[52px] items-center justify-between gap-2">
      <TapButton className="inline-flex h-11 items-center gap-2 rounded-pill surface-card px-4 text-sm font-semibold" aria-label="History" aria-expanded={historyOpen} onClick={()=>{setHistoryOpen(!historyOpen);setSelected(null);setClearRequested(false);}}><History size={16} aria-hidden="true"/>History</TapButton>
      {close&&<TapButton className={control} disabled={blocked} aria-label="Close Ivi" onClick={close}><X size={21} aria-hidden="true"/></TapButton>}
    </div>
    {copilot.discardRequested?<section aria-label="Discard unfinished draft?" className="surface-card rounded-card p-4 space-y-3" role="alert">
      <p className="text-sm font-semibold">Discard unfinished draft?</p><p className="text-sm text-muted-foreground">Your unsent changes will be lost.</p>
      <div className="flex items-center justify-end gap-2"><TapButton className="min-h-11 px-3 rounded-pill text-sm" onClick={copilot.cancelDiscard}>Keep editing</TapButton><TapButton className="min-h-11 px-4 rounded-pill bg-foreground text-background text-sm font-semibold" onClick={copilot.confirmDiscard}>Discard draft</TapButton></div>
    </section>:historyOpen&&<section aria-label="Session conversation history" className="surface-card rounded-card p-3 space-y-2 max-h-[55vh] overflow-y-auto overscroll-contain">
      {onNewChat&&<TapButton className="flex min-h-11 w-full items-center gap-2 rounded-inner px-3 text-sm font-semibold hover:bg-foreground/5" disabled={blocked||newChatDisabled} onClick={()=>{setHistoryOpen(false);setSelected(null);setClearRequested(false);onNewChat();}}><Plus size={17}/>New chat</TapButton>}
      {history.length===0&&<p className="px-3 py-2 text-sm text-muted-foreground">No conversations yet.</p>}
      {visible.map(thread=><div key={thread.id} className="space-y-2">
        <TapButton aria-expanded={selected===thread.id} className="flex min-h-11 w-full items-center gap-2 rounded-inner px-3 text-left hover:bg-foreground/5" onClick={()=>setSelected(selected===thread.id?null:thread.id)}><span className="min-w-0 flex-1 truncate text-sm font-medium">{thread.snapshot.turns[0]?.question}</span><ChevronRight size={17} className={selected===thread.id?'rotate-90':''}/></TapButton>
        {selected===thread.id&&<div className="space-y-3 px-3 pb-2" aria-label="Recorded conversation">{thread.snapshot.turns.map((turn,index)=><div className="space-y-2" key={index}><p className="ml-auto max-w-[90%] w-fit rounded-inner bg-foreground/5 px-3 py-2 text-xs break-words">{turn.question}</p><div className="flex gap-2 text-xs"><IviMark size={20}/><div className="min-w-0 space-y-1"><p className="font-semibold">{turn.response?.title}</p>{turn.response?.body&&<p className="text-muted-foreground break-words">{turn.response.body}</p>}</div></div></div>)}</div>}
      </div>)}
      {history.length>4&&<TapButton className="min-h-11 w-full text-sm text-muted-foreground" onClick={()=>setShowAll(!showAll)}>{showAll?'Show fewer':'See more ('+(history.length-4)+')'}</TapButton>}
            {clearRequested&&history.length>0?<div className="space-y-2 px-3 py-2" role="alert"><p className="text-sm font-semibold">Clear session history?</p><p className="text-xs text-muted-foreground">Only recorded conversations will be removed. Your current chat, unsent changes and submitted records stay intact.</p><div className="flex justify-end gap-2"><TapButton className="min-h-11 px-3 text-sm" onClick={()=>setClearRequested(false)}>Cancel</TapButton><TapButton className="min-h-11 rounded-pill bg-foreground text-background px-4 text-sm font-semibold" onClick={()=>{copilot.clearSessionHistory?.();setClearRequested(false);setSelected(null);setShowAll(false);}}>Clear history</TapButton></div></div>:<div className="flex items-center justify-between gap-2 px-3"><p className="text-xs text-muted-foreground">This session only</p>{history.length>0&&<TapButton className="min-h-11 text-xs text-muted-foreground" onClick={()=>setClearRequested(true)}>Clear history</TapButton>}</div>}
    </section>}
  </header>;
  return mobile&&sheet?.headerHost?createPortal(header,sheet.headerHost):header;
};
