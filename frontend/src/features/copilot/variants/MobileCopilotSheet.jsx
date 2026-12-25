import React, {useEffect,useRef} from 'react';
import { MobileDetailSheet } from '../../../components/mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../../../components/mobile/canon/WorkflowSheetNavigation';
import { ProposalSummary } from '../components/ProposalSummary';

export const MobileCopilotSheet = ({isOpen,onClose,proposal,isPreparing,error,...workflowProps}) => {
  const body=useRef(null);
  const pending=workflowProps.pendingAction;
  useEffect(()=>{
    if(!isOpen||!pending)return;
    const frame=requestAnimationFrame(()=>{
      const confirmation=body.current?.querySelector('[aria-label="Confirm Copilot action"]');
      confirmation?.scrollIntoView({block:'start',behavior:'instant'});
      confirmation?.querySelector('button')?.focus({preventScroll:true});
    });
    return ()=>cancelAnimationFrame(frame);
  },[isOpen,pending]);
  if(!isOpen)return null;
  return <MobileDetailSheet isOpen={isOpen} onClose={onClose} title="Copilot" workflowActive
    onWorkflowClose={onClose} workflowCloseDisabled={workflowProps.isExecuting}
    workflow={<>
      <WorkflowSheetHeader title="Copilot" subtitle="Guidance and next steps" />
      <div ref={body} data-copilot-mobile-body className="pb-5">
        <ProposalSummary mobile proposal={proposal} isPreparing={isPreparing} error={error} {...workflowProps}/>
      </div>
    </>}/>;
};
