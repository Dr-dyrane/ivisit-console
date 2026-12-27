import {CopilotActionButton} from '../../features/copilot';
import {createSubscriberRecordRequest} from '../../features/copilot/finalDomainRequests';
import React from 'react';
import { AlertTriangle, Calendar, CheckCircle2, Crown, Mail } from 'lucide-react';

import { MobileDetailSheet } from '../mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../mobile/canon/WorkflowSheetNavigation';
import { GroupPanel, MetricRow } from '../mobile/canon/GroupedList';

const formatDate = (value) => {
  if (!value) return 'Not set';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Not set' : date.toLocaleDateString();
};

const formatText = (value, fallback = 'Not set') => {
  const text = String(value || '').trim();
  return text ? text.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase()) : fallback;
};

const Detail = props => <MetricRow {...props}/>;

export const SubscriptionModal = ({ isOpen, onClose, subscriber, mode }) => {
  const viewMode = mode === 'view' && Boolean(subscriber);
  const status = formatText(subscriber?.status, 'Pending');
  const statusBadge = viewMode ? (
    <span className="rounded-pill bg-cyan-500/10 px-3 py-1 text-xs font-semibold text-cyan-700 dark:text-cyan-200">
      {status}
    </span>
  ) : null;

  return (
    <MobileDetailSheet isOpen={isOpen} onClose={onClose} title={viewMode ? 'Subscriber details' : 'Subscriber changes unavailable'} workflowActive onWorkflowClose={onClose}
      workflow={<><WorkflowSheetHeader title={viewMode ? 'Subscriber details' : 'Subscriber changes unavailable'} subtitle={viewMode ? subscriber.email || 'Subscriber record' : undefined}/>
      <div className="space-y-5 pb-5">
        {statusBadge}
      {viewMode && <CopilotActionButton compact label="Explain this subscriber" request={createSubscriberRecordRequest({subscriber})} onBeforeOpen={onClose}/>}
        {viewMode ? (
          <>
            <section className="rounded-card bg-muted/20 p-4">
              <p className="text-xs font-medium text-muted-foreground">Email</p>
              <p className="mt-2 break-words text-base font-semibold text-foreground">{subscriber.email || 'Not set'}</p>
            </section>
            <GroupPanel family="metric" label="Subscriber information" count={null}>
              <Detail icon={Crown} label="Plan" value={formatText(subscriber.type, 'Free')} />
              <Detail icon={CheckCircle2} label="Status" value={status} />
              <Detail icon={Calendar} label="Joined" value={formatDate(subscriber.subscription_date || subscriber.created_at)} />
              <Detail icon={Mail} label="Welcome email" value={subscriber.welcome_email_sent ? 'Sent' : 'Pending'} />
            </GroupPanel>
            <p className="rounded-inner bg-muted/25 px-4 py-3 text-sm text-muted-foreground">
              Subscriber and email changes are not available from this page.
            </p>
          </>
        ) : (
          <div className="rounded-card bg-amber-500/10 p-5 text-sm text-amber-900 dark:text-amber-200">
            Review subscriber details from the list. Adding subscribers and sending emails are not available here.
          </div>
        )}
      </div>
      </>}/>
  );
};

export default SubscriptionModal;
