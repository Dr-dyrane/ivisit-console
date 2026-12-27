import React from 'react';
import {CopilotActionButton} from '../../features/copilot';
import {createFinanceStatisticsRequest} from '../../features/copilot/finalDomainRequests';
import { BadgeCheck, Circle, Clock, CreditCard, Mail, Shield, Users, Wallet } from 'lucide-react';
import { MobileDetailSheet } from './MobileDetailSheet';
import { WorkflowSheetHeader } from './canon/WorkflowSheetNavigation';
import { GroupPanel, MetricRow } from './canon/GroupedList';

const labelize = key => String(key).replace(/_/g, ' ').replace(/^./, char => char.toUpperCase());
const group = (label, pairs) => ({label, pairs});
const distribution = (label, values, icon) => group(label, Object.entries(values || {}).map(([key,value]) => [labelize(key),value,icon]));
const finite = value => value != null && Number.isFinite(Number(value)) ? Number(value) : null;

export const FinanceStatisticsSheet = ({open,onClose,type,analytics={},blocked=false}) => {
  if (!open) return null;
  const a = analytics || {};
  const insurance = type === 'insurance';
  const subscription = type === 'subscription';
  const title = insurance ? 'Policy statistics' : subscription ? 'Subscriber statistics' : 'Payment statistics';
  const scope = a.distributionLabel || 'Current records';
  const groups = insurance ? [
    group('Policy status', [['Active',a.active,Shield,'success'],['Pending',a.pending,Clock,'warning'],['Expired',a.expired,Circle,'danger'],['Expiring soon',a.expiringSoon,Clock,'warning']]),
    group('Verification', [['Verified',a.verified,BadgeCheck,'success']]),
    distribution('Providers · '+scope,a.byProvider,Shield),
    distribution('Plan types · '+scope,a.byCategory,Shield),
  ] : subscription ? [
    group('Subscription status', [['Active',a.active,Users,'success'],['Pending',a.pending,Clock,'warning'],['Unsubscribed',a.unsubscribed,Circle,'muted']]),
    group('Subscription activity', [['New subscribers',a.newUsers,Users,'primary'],['Welcome emails sent',a.welcomeEmailsSent,Mail]]),
    distribution('Plan types',a.byType,Users),
  ] : [
    group('Payment activity', [['Completed',a.completed,CreditCard,'success'],['Needs review',a.needsReview,Clock,'warning'],['Last 30 days',a.recent,Clock]]),
    distribution('Activity sources',a.byCategory,Wallet),
    distribution('Payment status',a.byStatus,CreditCard),
  ];
  return <MobileDetailSheet isOpen onClose={onClose} title={title} workflowActive onWorkflowClose={onClose}
    workflow={<>
      <WorkflowSheetHeader title={title} subtitle={scope}/>
      <div className="space-y-5 pb-5" data-finance-statistics={type}>
        <div className="px-2 pt-2">
          <p className="text-xs font-medium text-muted-foreground">{insurance ? 'Matching policies' : subscription ? scope : 'Records currently shown'}</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums text-foreground">{finite(a.total) ?? '—'}</p>
        </div>
        <CopilotActionButton label="Explain these numbers" request={createFinanceStatisticsRequest({type,analytics,blocked})} onBeforeOpen={onClose}/>
        {groups.filter(({pairs})=>pairs.length).map(({label,pairs})=><GroupPanel key={label} label={label} count={null} family="metric">
          {pairs.map(([label,value,icon,tone])=><MetricRow key={label} {...{label,value:finite(value),icon,tone}}/>)}
        </GroupPanel>)}
      </div>
    </>}/>;
};
