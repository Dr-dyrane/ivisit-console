import React, {useEffect,useRef,useState} from 'react';
import {IviHeader} from '../components/IviHeader';
import {DetailRailActionHost} from '../../../components/console/WorkspaceStage';
import {CopilotComposer} from '../components/CopilotComposer';
import { QuietFleetReadiness } from '../components/QuietFleetReadiness';
import { quietReadOnlyFinding } from '../components/quietReadOnlyFinding';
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
  onNewChat,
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
  const quiet=!guide&&!pendingAction&&!isPreparing&&!error&&!isExecuting&&!executionError?quietReadOnlyFinding(proposal):null;
  useEffect(()=>{if(inGuide)content.current?.scrollTo({top:0,behavior:'instant'});},[inGuide]);
  useEffect(()=>{
    if(!isOpen||!pendingAction)return;
    const frame=requestAnimationFrame(()=>{
      const confirmation=body.current?.querySelector('[aria-label="Confirm Ivi action"]');
      confirmation?.scrollIntoView({block:'start',behavior:'instant'});
      confirmation?.querySelector('button')?.focus({preventScroll:true});
    });
    return ()=>cancelAnimationFrame(frame);
  },[isOpen,pendingAction]);
  if (!isOpen) return null;

  return (
    <section ref={body}
      aria-label="Ivi guidance"
      className={`h-full min-h-0 flex flex-col ${className}`}
      data-copilot-rail
      data-context-panel-content="true"
    >
      <div className="shrink-0 mb-3"><IviHeader quietPresence={Boolean(quiet)} onClose={onClose} onNewChat={onNewChat} newChatDisabled={Boolean(pendingAction)} disabled={isExecuting||guide?.busy}/></div>
      <div ref={content} data-ivi-conversation-body className="min-h-0 flex-1 overflow-y-auto overscroll-contain no-scrollbar">
      {quiet?<DetailRailActionHost host={composerHost}><QuietFleetReadiness key={JSON.stringify([proposal.actionId,proposal.title,proposal.evidence])} proposal={proposal} finding={quiet} onClose={onClose} onAsk={onAsk}/></DetailRailActionHost>:guide?<DetailRailActionHost host={composerHost}><GroundedGuidePanel key={guide.sessionId} {...guide}/></DetailRailActionHost>:<ProposalSummary mobile
        proposal={proposal}
        isPreparing={isPreparing}
        error={error}
        onRetry={onRetry}
        onHideReview={onAsk}
        pendingAction={pendingAction}
        isExecuting={isExecuting}
        executionError={executionError}
        onPrepareAction={onPrepareAction}
        onCancelAction={onCancelAction}
        onConfirmAction={onConfirmAction}
      />}
      </div>
      {(guide||quiet)&&<div ref={setComposerHost} className="shrink-0 pt-3 empty:hidden"/>}
      {!quiet&&!guide&&!pendingAction&&!isExecuting&&onAsk&&<div className="shrink-0 pt-3"><CopilotComposer onAsk={onAsk}/></div>}
    </section>
  );
};
