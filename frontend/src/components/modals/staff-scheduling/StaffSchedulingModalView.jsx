import React from 'react';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { WorkflowHeading } from '../hospital/HospitalWorkflowLayout';
import { StaffScheduleForm } from './StaffScheduleForm';
import { StaffScheduleOverview } from './StaffScheduleOverview';

export const StaffSchedulingModalView = ({ controller, isOpen, onClose }) => {
  const { activeTab, loadError, notice, readsEnabled, refreshing, mutationPending, cancelForm } = controller;
  const editing = activeTab !== 'overview';
  return <MobileDetailSheet isOpen={isOpen} onClose={onClose} title="Staff schedules"
    workflowActive workflowCloseDisabled={mutationPending} onWorkflowClose={onClose}
    workflow={<div className="space-y-3">
      <WorkflowHeading title={editing ? activeTab === 'edit' ? 'Edit shift' : 'Add shift' : 'Staff schedules'}
        onBack={editing ? cancelForm : undefined} backDisabled={mutationPending}/>
      {!readsEnabled && <p className="text-sm text-muted-foreground" role="status">Staff schedules are not available right now.</p>}
      {loadError && <p className="text-sm text-destructive" role="alert">{loadError}</p>}
      {editing ? <StaffScheduleForm controller={controller}/> : <StaffScheduleOverview controller={controller}/>}
      <p className="px-4 pb-3 text-xs text-muted-foreground" role="status" aria-live="polite">{refreshing ? 'Refreshing schedule...' : notice}</p>
    </div>}/>;
};
