import React from 'react';
import { bedIdentity, requestIdentity } from '../../../constants/recordIdentity';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { WorkflowSheetHeader } from '../canon/WorkflowSheetNavigation';
import { GroupPanel, Hairline, MetricRow } from '../canon/GroupedList';

const reportedCount = value => value != null && value !== '' && Number.isSafeInteger(Number(value)) && Number(value) >= 0 ? Number(value) : null;

const StatGroup = ({ label, rows }) => <GroupPanel label={label} count={null}>
  {rows.map((row, index) => <React.Fragment key={row.label}>
    {index > 0 && <Hairline />}
    <MetricRow {...row} />
  </React.Fragment>)}
</GroupPanel>;

export const RequestStatisticsSheet = ({ open, onClose, stats, loading, error }) => {
  if (!open) return null;
  const unavailable = loading || error || !stats;
  const value = key => unavailable ? null : reportedCount(stats[key]);
  return <MobileDetailSheet isOpen onClose={onClose} title="Request statistics" workflowActive onWorkflowClose={onClose}
    workflow={<>
      <WorkflowSheetHeader title="Request statistics" subtitle="Current snapshot" />
      <div className="space-y-5 pb-5" data-request-statistics>
        <div className="px-2 pt-2">
          <p className="text-xs font-medium text-muted-foreground">Matching requests · all statuses</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums text-foreground">{value('total') ?? '—'}</p>
          {unavailable && <p className="mt-1 text-xs text-muted-foreground">{loading ? 'Updating statistics…' : 'Statistics unavailable. Refresh Requests to try again.'}</p>}
        </div>
        <StatGroup label="Care activity" rows={[
          {label:'Needs attention',value:value('pending'),...requestIdentity.needsAttention},
          {label:'Active',value:value('active'),...requestIdentity.active},
          {label:'Accepted',value:value('accepted'),...requestIdentity.accepted,tone:'primary'},
          {label:'Arrived',value:value('arrived'),...requestIdentity.arrived,tone:'primary'},
          {label:'Completed',value:value('completed'),...requestIdentity.completed},
          {label:'Cancelled',value:value('cancelled'),...requestIdentity.cancelled},
        ]}/>
        <StatGroup label="Services" rows={[
          {label:'Beds',value:value('bed'),...bedIdentity('all')},
          {label:'Ambulance',value:value('ambulance'),...requestIdentity.ambulance},
          {label:'Booking',value:value('booking'),...requestIdentity.booking},
        ]}/>
      </div>
    </>}/>
};
