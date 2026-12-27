import React from 'react';
import { CheckCircle, Clock, XCircle } from 'lucide-react';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { WorkflowSheetHeader } from '../canon/WorkflowSheetNavigation';
import { CopilotActionButton } from '../../../features/copilot';
import { createApprovalStatisticsRequest } from '../../../features/copilot/staffApprovalEvidence';
import { GroupPanel, MetricRow } from '../canon/GroupedList';

export const ApprovalStatisticsSheet = ({ open, onClose, queueType, stats, loading, error }) => {
  if (!open) return null;
  const valid = value => !loading && !error && value !== null && value !== undefined && Number.isSafeInteger(Number(value)) && Number(value) >= 0 ? Number(value) : null;
  const noun = queueType === 'providers' ? 'Provider' : 'Facility';
  const rows = [
    { label: 'Pending review', value: valid(stats?.pending), icon: Clock, tone: 'warning' },
    { label: 'Approved', value: valid(stats?.approved), icon: CheckCircle, tone: 'success' },
    ...(queueType === 'organizations' ? [{ label: 'Rejected', value: valid(stats?.rejected), icon: XCircle, tone: 'danger' }] : []),
  ];
  return (
    <MobileDetailSheet isOpen onClose={onClose} title={noun+' statistics'} workflowActive onWorkflowClose={onClose}
      workflow={<><WorkflowSheetHeader title={noun+' statistics'}/><div className="space-y-4 pb-5" data-approval-statistics>
        <div className="px-2 pt-1"><p className="text-xs font-medium text-muted-foreground">Applications in scope</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums text-foreground">{valid(stats?.total) ?? '—'}</p>
          {(loading || error) && <p role="status" className="mt-1 text-xs text-muted-foreground">{loading ? 'Updating statistics…' : 'Statistics unavailable. Refresh the queue to try again.'}</p>}
        </div>
        <CopilotActionButton label="Explain these numbers" request={createApprovalStatisticsRequest({stats,queueType,unavailable:!!(loading||error)})} onBeforeOpen={onClose}/>
        <GroupPanel label="Status" count={null} family="metric">{rows.map(row => <MetricRow key={row.label} {...row}/>)}</GroupPanel>
      </div></>}/>
  );
};
