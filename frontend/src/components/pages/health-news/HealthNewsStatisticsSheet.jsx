import React from 'react';
import {CopilotActionButton} from '../../../features/copilot';
import {createNewsStatisticsRequest} from '../../../features/copilot/finalDomainRequests';
import { Clock, Eye, Globe, Newspaper, Tag } from 'lucide-react';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../../mobile/canon/WorkflowSheetNavigation';
import { GroupPanel, MetricRow } from '../../mobile/canon/GroupedList';
import { NEWS_CATEGORY_IDENTITY } from './healthNewsPageModel';
import { categoryLabel } from '../../../utils/recordCategoryLabels';
const count = value => value === null || value === undefined || value === '' || !Number.isFinite(Number(value)) ? null : Number(value);
export const HealthNewsStatisticsSheet = ({open,onClose,analytics={},statsUnavailable=false,loading=false,error=false}) => {
  if(!open)return null;
  const value=key=>loading||error?null:count(analytics[key]);
  return <MobileDetailSheet isOpen onClose={onClose} title="News statistics" workflowActive onWorkflowClose={onClose} workflow={<>
    <WorkflowSheetHeader title="News statistics"/>
    <div className="space-y-5 pb-5" data-news-statistics>
      <div className="px-2 pt-2">
        <p className="text-xs font-medium text-muted-foreground">{statsUnavailable?'Loaded articles':'Matching published articles'}</p>
        <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums text-foreground">{value('total')??'—'}</p>
        {(loading||error||statsUnavailable)&&<p className="text-xs text-muted-foreground">{loading?'Updating statistics…':error?'Statistics unavailable. Refresh to try again.':'Counts are from loaded rows only.'}</p>}
      </div>
      <CopilotActionButton label="Explain these numbers" request={createNewsStatisticsRequest({analytics,statsUnavailable,loading,error})} onBeforeOpen={onClose}/>
        <GroupPanel label="Feed" family="metric">
        <MetricRow label="Published" value={value('published')} icon={Eye} tone="success"/>
        <MetricRow label="Recent" value={value('recent')} icon={Clock} tone="warning"/>
      </GroupPanel>
      <p className="px-2 text-xs text-muted-foreground">{analytics.distributionLabel||'Current page'}</p>
      <GroupPanel label="Sources" family="metric">
        {Object.entries(analytics.bySource||{}).map(([key,n])=><MetricRow key={key} label={key} value={count(n)} icon={Globe} tone="primary"/>)}
      </GroupPanel>
      <GroupPanel label="Categories" family="metric">
        {Object.entries(analytics.byCategory||{}).map(([key,n])=><MetricRow key={key} label={categoryLabel(key)} value={count(n)} icon={NEWS_CATEGORY_IDENTITY[key]?.icon||Tag} tone={NEWS_CATEGORY_IDENTITY[key]?.tone||'muted'}/>)}
      </GroupPanel>
    </div>
  </>}/>;
};
