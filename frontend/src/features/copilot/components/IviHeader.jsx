import React from 'react';
import {createPortal} from 'react-dom';
import {Moon,Sun,SquarePen,X} from 'lucide-react';
import {useTheme} from '../../../contexts/ThemeContext';
import {useAuth} from '../../../contexts/AuthContext';
import {useWorkflowSheetNavigation} from '../../../components/mobile/canon/WorkflowSheetNavigation';
import {TapButton} from '../../../components/mobile/canon/Tap';
import {IviMark} from './IviMark';

const control='flex h-11 w-11 shrink-0 items-center justify-center rounded-pill text-foreground hover:bg-foreground/10 focus-visible:bg-foreground/10 disabled:opacity-35';
export const IviHeader=({onClose,onNewChat,disabled=false,newChatDisabled=false,mobile=false})=>{
  const sheet=useWorkflowSheetNavigation();
  const {theme,toggleTheme}=useTheme()||{};
  const {isIsolatedDemo}=useAuth();
  const close=onClose||sheet?.onClose;
  const blocked=disabled||sheet?.closeDisabled;
  const header=<header data-ivi-header data-workflow-sheet-header={mobile?true:undefined} className="flex min-h-[52px] items-center justify-between gap-1">
    <div className="flex min-w-0 flex-1 items-center gap-2"><IviMark size={38}/><div className="min-w-0"><h2 className="text-[17px] leading-tight font-semibold">Ivi</h2>{isIsolatedDemo&&<span className="text-[11px] text-muted-foreground">Demo</span>}</div></div>
    {toggleTheme&&<TapButton className={control} aria-label={theme==='dark'?'Use light theme':'Use dark theme'} onClick={toggleTheme}>{theme==='dark'?<Sun size={19}/>:<Moon size={19}/>}</TapButton>}
    {onNewChat&&<TapButton className={control} aria-label="New chat" title="New chat" disabled={blocked||newChatDisabled} onClick={onNewChat}><SquarePen size={18}/></TapButton>}
    {close&&<TapButton className={control} disabled={blocked} aria-label="Close Ivi" onClick={close}><X size={20}/></TapButton>}
  </header>;
  return mobile&&sheet?.headerHost?createPortal(header,sheet.headerHost):header;
};
