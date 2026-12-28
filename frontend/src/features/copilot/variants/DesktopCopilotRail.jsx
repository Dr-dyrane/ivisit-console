import React, {useEffect,useRef,useState} from 'react';
import { Sparkles, X } from 'lucide-react';
import { Button } from '../../../components/ui/button';
import {DetailRailActionHost} from '../../../components/console/WorkspaceStage';
import {CopilotComposer} from '../components/CopilotComposer';
import { GroundedGuidePanel } from '../components/GroundedGuidePanel';
import { ProposalSummary } from '../components/ProposalSummary';

/**
 * Context-panel compatible content. It owns no fixed geometry so the global
 * ContextPanel shell can mount it without creating a competing desktop rail.
 */
export const DesktopCopilotRail = ({
  isOpen,
  guide,
  onAsk,
  onClose,
  proposal,
  isPreparing,
  error,
  pendingAction,
  isExecuting,
  executionError,
  onRetry,
  onPrepareAction,
  onCancelAction,
  onConfirmAction,
  className = '',
}) => {
  const body=useRef(null);
  const content=useRef(null);
  const [composerHost,setComposerHost]=useState(null);
  const inGuide=Boolean(guide);
  useEffect(()=>{if(inGuide)content.current?.scrollTo({top:0,behavior:'instant'});},[inGuide]);
  useEffect(()=>{
    if(!isOpen||!pendingAction)return;
    const frame=requestAnimationFrame(()=>{
      const confirmation=body.current?.querySelector('[aria-label="Confirm Copilot action"]');
      confirmation?.scrollIntoView({block:'start',behavior:'instant'});
      confirmation?.querySelector('button')?.focus({preventScroll:true});
    });
    return ()=>cancelAnimationFrame(frame);
  },[isOpen,pendingAction]);
  if (!isOpen) return null;

  return (
    <section ref={body}
      aria-label="Copilot guidance"
      className={`h-full min-h-0 flex flex-col ${className}`}
      data-copilot-rail
      data-context-panel-content="true"
    >
      <div className="sticky top-0 z-10 -mx-4 -mt-4 mb-4 flex items-center justify-between gap-3 bg-background/[0.78] px-4 pb-3 pt-4 backdrop-blur-[4px] dark:bg-background/[0.74]">
        <div className="flex min-w-0 items-center gap-2">
          <span data-copilot-header-orb className="flex h-8 w-8 shrink-0 items-center justify-center rounded-pill identity-orb bg-primary/10 text-primary">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-foreground">Copilot</p>
            <p className="truncate text-xs text-muted-foreground">{guide?'Guided help':'Quick insights'}</p>
          </div>
        </div>
        <Button
          type="button"
          variant="ghost"
          onClick={onClose}
          disabled={guide?.busy}
          className="h-8 w-8 shrink-0 rounded-pill p-0 text-muted-foreground hover:bg-foreground/10 hover:text-foreground focus-visible:bg-foreground/10 focus-visible:text-foreground active:bg-foreground/15"
          aria-label="Close Copilot"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>
      <div ref={content} className="min-h-0 flex-1 overflow-y-auto overscroll-contain no-scrollbar">
      {guide?<DetailRailActionHost host={composerHost}><GroundedGuidePanel {...guide}/></DetailRailActionHost>:<ProposalSummary mobile
        proposal={proposal}
        isPreparing={isPreparing}
        error={error}
        onRetry={onRetry}
        pendingAction={pendingAction}
        isExecuting={isExecuting}
        executionError={executionError}
        onPrepareAction={onPrepareAction}
        onCancelAction={onCancelAction}
        onConfirmAction={onConfirmAction}
      />}
      </div>
      {guide&&<div ref={setComposerHost} className="shrink-0 pt-3 empty:hidden"/>}
      {!guide&&!pendingAction&&!isExecuting&&onAsk&&<div className="shrink-0 pt-3"><CopilotComposer onAsk={onAsk}/></div>}
    </section>
  );
};
