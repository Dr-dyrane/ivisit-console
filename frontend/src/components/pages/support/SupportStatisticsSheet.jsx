import React from 'react';
import {CopilotActionButton} from '../../../features/copilot';
import {createSupportStatisticsRequest} from '../../../features/copilot/finalDomainRequests';
import { AlertCircle, CheckCircle, Clock, Flag, Headphones, Ticket, Tag } from 'lucide-react';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../../mobile/canon/WorkflowSheetNavigation';
import { GroupPanel, MetricRow } from '../../mobile/canon/GroupedList';
import { SUPPORT_CATEGORY_IDENTITY, SUPPORT_PRIORITY_TONES } from './supportTicketsModel';
import { categoryLabel } from '../../../utils/recordCategoryLabels';

const count = value => value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? null : Number(value);
export const SupportStatisticsSheet = ({open,onClose,analytics={},stats,loading=false,error=false}) => {
  if(!open)return null;
  const exact=!loading&&!error&&stats?.exactCounts===true;
  const value=key=>exact?count(stats?.[key]):null;
  return <MobileDetailSheet isOpen onClose={onClose} title="Support statistics" workflowActive onWorkflowClose={onClose} workflow={<>
    <WorkflowSheetHeader title="Support statistics"/>
    <div className="space-y-5 pb-5" data-support-statistics>
      <div className="px-2 pt-2">
        <p className="text-xs font-medium text-muted-foreground">Matching support requests</p>
        <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums text-foreground">{value('total')??'—'}</p>
        {!exact&&<p className="text-xs text-muted-foreground">{loading?'Updating statistics…':'Statistics unavailable. Refresh to try again.'}</p>}
      </div>
      <CopilotActionButton label="Explain these numbers" request={createSupportStatisticsRequest({stats,loading,error})} onBeforeOpen={onClose}/>
        <GroupPanel label="Status" family="metric">
        <MetricRow label="Open" value={value('open')} icon={AlertCircle} tone="warning"/>
        <MetricRow label="In progress" value={value('inProgress')} icon={Headphones} tone="active"/>
        <MetricRow label="Resolved" value={value('resolved')} icon={CheckCircle} tone="success"/>
        <MetricRow label="Urgent" value={value('urgent')} icon={Flag} tone="danger"/>
      </GroupPanel>
      <p className="px-2 text-xs text-muted-foreground">{analytics.distributionLabel||'Current page'} · {analytics.visibleCount??0} loaded</p>
      <GroupPanel label="Priority" family="metric">
        {Object.entries(analytics.byPriority||{}).map(([key,n])=><MetricRow key={key} label={categoryLabel(key)} value={count(n)} icon={Flag} tone={SUPPORT_PRIORITY_TONES[key]||'muted'}/>)}
      </GroupPanel>
      <GroupPanel label="Category" family="metric">
        {Object.entries(analytics.byCategory||{}).map(([key,n])=><MetricRow key={key} label={categoryLabel(key)} value={count(n)} icon={SUPPORT_CATEGORY_IDENTITY[key]?.icon||Tag} tone={SUPPORT_CATEGORY_IDENTITY[key]?.tone||'muted'}/>)}
      </GroupPanel>
      <GroupPanel label="Resolution" family="metric">
        <MetricRow label="Avg. on page" value={count(analytics.averageResolutionTime)===null?null:`${Number(analytics.averageResolutionTime).toFixed(1)}h`} icon={Clock} tone="primary"/>
      </GroupPanel>
    </div>
  </>}/>;
};
