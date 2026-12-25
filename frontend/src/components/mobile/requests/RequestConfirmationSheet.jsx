import React from 'react';
import { requestIdentity } from '../../../constants/recordIdentity';
import { WorkflowSheetHeader } from '../canon/WorkflowSheetNavigation';
import { ModalShell } from '../../ui/ModalShell';
import { WorkflowSheetNavigationProvider } from '../canon/WorkflowSheetNavigation';
import { WorkflowPrimary, WorkflowBack } from '../../modals/hospital/HospitalWorkflowLayout';

export const RequestConfirmationSheet = ({ isOpen, onClose, onConfirm, title, description, variant, confirmLabel, isLoading }) => {
  const [host, setHost] = React.useState(null);
  const destructive = variant === 'destructive';
  const Icon = destructive ? requestIdentity.confirmationWarning.icon : requestIdentity.confirmation.icon;
  return <ModalShell isOpen={isOpen} onClose={isLoading ? () => {} : onClose} size="sm" hideClose workflowSheet
    ariaLabel={title} headerSlot={<div ref={setHost} className="px-4 pt-2"/>}
    footer={<div className="space-y-1">
      {destructive
        ? <button type="button" disabled={isLoading} onClick={onConfirm} className="min-h-12 w-full rounded-button bg-destructive/10 text-sm font-medium text-destructive hover:bg-destructive/15">{isLoading ? 'Processing…' : confirmLabel}</button>
        : <WorkflowPrimary onClick={onConfirm} disabled={isLoading}>{isLoading ? 'Processing…' : confirmLabel}</WorkflowPrimary>}
      <WorkflowBack onClick={onClose} disabled={isLoading}>Cancel</WorkflowBack>
    </div>}>
    <WorkflowSheetNavigationProvider onClose={onClose} closeDisabled={isLoading} headerHost={host}>
      {host && <WorkflowSheetHeader title={title}/>}
      <div className="px-6 pb-5 pt-2 text-center">
        <span className={'mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-pill '+(destructive ? 'bg-destructive/10 text-destructive' : 'bg-foreground/10 text-foreground')}><Icon className="h-5 w-5"/></span>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
    </WorkflowSheetNavigationProvider>
  </ModalShell>;
};
