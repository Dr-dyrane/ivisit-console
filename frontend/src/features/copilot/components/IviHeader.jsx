import React,{useState} from 'react';
import {createPortal} from 'react-dom';
import {useLocation} from 'react-router-dom';
import {getRouteLabel,PageBackGlyph} from '../../../components/navigation/PageBackControl';
import {navigationIdentity} from '../../../config/navigationIdentity';
import {IviMark} from './IviMark';
import {History,X,ChevronRight,Plus,Trash2} from 'lucide-react';
import {motion,useReducedMotion} from 'framer-motion';
import {useWorkflowSheetNavigation} from '../../../components/mobile/canon/WorkflowSheetNavigation';
import {TapButton} from '../../../components/mobile/canon/Tap';
import {useConsoleCopilot} from '../ConsoleCopilotContext';

const control='flex h-11 w-11 shrink-0 items-center justify-center rounded-pill text-foreground hover:bg-foreground/10 focus-visible:bg-foreground/10 disabled:opacity-35';
export const IviHeader=({onClose,onNewChat,disabled=false,newChatDisabled=false,mobile=false,hideHistory=false,quietPresence=false})=>{
  const sheet=useWorkflowSheetNavigation(),copilot=useConsoleCopilot(),reduceMotion=useReducedMotion(),location=useLocation();
  const [historyOpen,setHistoryOpen]=useState(false),[showAll,setShowAll]=useState(false),[deleteRequested,setDeleteRequested]=useState(null);
  const close=onClose||sheet?.onClose,blocked=disabled||sheet?.closeDisabled;
  const history=copilot.sessionThreads||[],visible=showAll?history:history.slice(0,4);
  const review=copilot.guide?.review;
  const today=copilot.proposal?.actionId==='dashboard.explain';
  const currentTopic=review?.dispatchMode?'Dispatch queue':review?.completedMode?'Completed rides':review?'Request review':today?'Today':null;
  const contextDot=({active:"bg-sky-500",success:"bg-emerald-500",primary:"bg-primary",muted:"bg-muted-foreground"})[navigationIdentity(location.pathname).tone]||"bg-muted-foreground";
  const leaveHistory=()=>{setHistoryOpen(false);setDeleteRequested(null);};
  const enterHistory=()=>{window.dispatchEvent(new Event('ivi-voice-stop'));setHistoryOpen(true);setDeleteRequested(null);setShowAll(false);};
  const remove=()=>{if(deleteRequested?.all)copilot.clearSessionHistory?.();else if(deleteRequested)copilot.deleteSessionThread?.(deleteRequested.id);setDeleteRequested(null);};
  const historyFocused=!hideHistory&&historyOpen&&!copilot.discardRequested;
  const header=<header data-ivi-header data-ivi-history-open={historyFocused?true:undefined} data-workflow-sheet-header={mobile?true:undefined} className="relative space-y-2">
    {quietPresence&&!historyFocused?<div className="relative flex min-h-[52px] items-center justify-between gap-2">
      {close?<TapButton className={control} disabled={blocked} aria-label="Close Ivi" onClick={close}><X size={21} aria-hidden="true"/></TapButton>:<span/>}
      <h2 className="absolute left-1/2 -translate-x-1/2 text-lg font-semibold">Ivi</h2>
      {!hideHistory?<TapButton className={control} aria-label="History" aria-expanded={false} onClick={enterHistory}><History size={19} aria-hidden="true"/></TapButton>:<span/>}
    </div>:(!hideHistory||close)&&<div className="relative flex min-h-[52px] items-center justify-between gap-2">
      {historyFocused?<><TapButton className={control+" text-[hsl(var(--spark)/0.9)]"} aria-label="Back to chat" onClick={leaveHistory}><PageBackGlyph/></TapButton><h2 className="absolute left-1/2 -translate-x-1/2 text-lg font-semibold">History</h2></>:!hideHistory&&<TapButton className="inline-flex h-11 items-center gap-2 rounded-pill surface-card px-4 text-sm font-semibold" aria-label="History" aria-expanded={false} onClick={enterHistory}><History size={16} aria-hidden="true"/>History</TapButton>}
      {close&&<TapButton className={control} disabled={blocked} aria-label="Close Ivi" onClick={close}><X size={21} aria-hidden="true"/></TapButton>}
    </div>}
    {!quietPresence&&!historyFocused&&!today&&copilot.phase!=='guide'&&copilot.proposal&&<p data-ivi-context-label className="flex items-center gap-2 px-1 text-xs font-medium text-muted-foreground"><span className={"h-1.5 w-1.5 rounded-pill "+contextDot}/> {getRouteLabel(location.pathname)}</p>}
    {copilot.discardRequested?<section aria-label="Discard unfinished draft?" className="surface-card rounded-card p-4 space-y-3" role="alert">
      <p className="text-sm font-semibold">Discard unfinished draft?</p><p className="text-sm text-muted-foreground">Your unsent changes will be lost.</p>
      <div className="flex items-center justify-end gap-2"><TapButton className="min-h-11 px-3 rounded-pill text-sm" onClick={copilot.cancelDiscard}>Keep editing</TapButton><TapButton className="min-h-11 px-4 rounded-pill bg-foreground text-background text-sm font-semibold" onClick={copilot.confirmDiscard}>Discard draft</TapButton></div>
    </section>:historyFocused&&<motion.section aria-label="Session conversation history" data-ivi-history-page initial={reduceMotion?false:{opacity:0,y:4}} animate={{opacity:1,y:0}} transition={{duration:.18}} className="flex flex-col min-h-0 gap-4 overflow-y-auto overscroll-contain pb-5">
      {onNewChat&&<TapButton className="flex min-h-12 w-full items-center justify-center gap-2 rounded-pill surface-card px-3 text-sm font-semibold" disabled={blocked||newChatDisabled} onClick={()=>{leaveHistory();onNewChat();}}><Plus size={18}/>New chat</TapButton>}
      {currentTopic&&<div className="space-y-2">
        <p className="px-1 text-xs font-medium text-muted-foreground">Current chat</p>
        <TapButton onClick={leaveHistory} className="flex w-full min-h-14 items-center gap-3 px-4 surface-card rounded-card">
          <IviMark/><span className="flex-1 text-left text-sm font-medium">{currentTopic}</span>
          <span className="text-xs text-muted-foreground">Return to chat</span>
        </TapButton>
      </div>}
      {copilot.setMemoryEnabled&&<div className="flex items-center justify-between gap-2 px-1"><span className="text-xs text-muted-foreground">Remember new guides this session</span><TapButton role="switch" aria-checked={copilot.memoryEnabled!==false} aria-label="Remember new guides this session" className="min-h-11 px-2 text-sm font-medium" onClick={()=>copilot.setMemoryEnabled(copilot.memoryEnabled===false)}>{copilot.memoryEnabled===false?'Off':'On'}</TapButton></div>}
      {history.length===0?<p className="py-8 text-center text-sm text-muted-foreground">No saved chats yet.</p>:<div className="space-y-3">
        <div className="flex items-center justify-between px-1"><p className="text-xs font-medium text-muted-foreground">This session only</p>{!deleteRequested&&<TapButton className="min-h-11 px-2 text-xs text-muted-foreground" onClick={()=>setDeleteRequested({all:true})}>Clear history</TapButton>}</div>
        {Array.from({length:Math.ceil(visible.length/4)},(_,i)=><div key={i} className="surface-card rounded-card overflow-hidden">{visible.slice(i*4,i*4+4).map(thread=><div key={thread.id} className="flex items-center min-h-14">
          <TapButton disabled={blocked||newChatDisabled} className="flex min-h-14 min-w-0 flex-1 items-center gap-2 px-4 text-left hover:bg-foreground/5" onClick={()=>{leaveHistory();copilot.resumeGuideChat?.(thread.id);}}><span className="min-w-0 flex-1 truncate text-sm font-medium">{thread.snapshot.turns[0]?.question}</span><ChevronRight size={17}/></TapButton>
          <TapButton className={control+' text-muted-foreground mr-1'} aria-label={'Delete conversation: '+thread.snapshot.turns[0]?.question} onClick={()=>setDeleteRequested({id:thread.id})}><Trash2 size={16}/></TapButton>
        </div>)}</div>)}
        {history.length>4&&<TapButton className="min-h-11 w-full text-sm text-muted-foreground" onClick={()=>setShowAll(!showAll)}>{showAll?'Show fewer':'See more ('+(history.length-4)+')'}</TapButton>}
      </div>}
      {deleteRequested&&<div className="space-y-2 surface-card rounded-card p-4" role="alert"><p className="text-sm font-semibold">{deleteRequested.all?'Clear session history?':'Delete this conversation?'}</p><p className="text-xs text-muted-foreground">Only recorded conversations will be removed. Your current chat, unsent changes and submitted records stay intact.</p><div className="flex justify-end gap-2"><TapButton className="min-h-11 px-3 text-sm" onClick={()=>setDeleteRequested(null)}>Cancel</TapButton><TapButton className="min-h-11 rounded-pill bg-foreground text-background px-4 text-sm font-semibold" onClick={remove}>{deleteRequested.all?'Clear history':'Delete conversation'}</TapButton></div></div>}
    </motion.section>}
  </header>;
  return mobile&&sheet?.headerHost?createPortal(header,sheet.headerHost):header;
};
