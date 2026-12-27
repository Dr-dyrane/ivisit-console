import React from 'react';
import {CopilotActionButton} from '../../../features/copilot';
import {createAnalyticsStatisticsRequest} from '../../../features/copilot/finalDomainRequests';
import { Activity, CheckCircle2, Clock3, FileText, Hospital } from 'lucide-react';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../../mobile/canon/WorkflowSheetNavigation';
import { GroupPanel, MetricRow } from '../../mobile/canon/GroupedList';
import { requestIdentity, bedIdentity } from '../../../constants/recordIdentity';
import { formatAnalyticsWindow, formatMetricNumber, formatResponseMinutes } from '../../analytics/AnalyticsSummaryPrimitives';

export const getAnalyticsBreakdownIdentity = (name='', category=false) => {
  const normalized = String(name).toLowerCase().replace(/_/g,' ');
  if(category) {
    if(normalized.includes('ambulance')) return requestIdentity.ambulance;
    if(normalized.includes('bed')) return bedIdentity('all');
    if(normalized.includes('booking')) return requestIdentity.booking;
    return requestIdentity.service;
  }
  if(normalized.includes('completed')) return requestIdentity.completed;
  if(normalized.includes('cancel')) return requestIdentity.cancelled;
  if(normalized.includes('accepted')) return {...requestIdentity.accepted,tone:'active'};
  if(normalized.includes('arrived')) return requestIdentity.arrived;
  if(normalized.includes('pending') || normalized.includes('declined')) return requestIdentity.needsAttention;
  if(normalized.includes('progress') || normalized.includes('active')) return requestIdentity.active;
  return requestIdentity.status;
};

const MetricGroup = ({label,rows,emptyLabel='No records in this window'}) => <GroupPanel label={label} count={null} family="metric">
  {rows.length ? rows.map(row=><MetricRow key={row.label} {...row}/>) : <p className="px-2 py-4 text-sm text-muted-foreground">{emptyLabel}</p>}
</GroupPanel>;

// Read-only: existing reporting data and lifecycle labels, no new operations.
// Canonical Hospital/Request statistics sheet anatomy replaces the older
// generic multi-step dialog, which incorrectly treated fleet count as active requests.
export const AnalyticsStatisticsSheet = ({open,onClose,stats,requestSample,sourceReadiness,requestsByStatus=[],emergencyTypes=[],timeRange,isFetching}) => {
  if(!open) return null;
  const sourceReady = Boolean(sourceReadiness?.requests);
  const count = key => sourceReady ? formatMetricNumber(stats?.[key]) : null;
  const sample = requestSample?.complete === true ? 'Matching requests · all statuses' : 'Latest loaded requests';
  const groupRows = (items,category) => sourceReady ? items.map(item=>({label:item.name,value:formatMetricNumber(item.value),...getAnalyticsBreakdownIdentity(item.name,category)})) : [];
  return <MobileDetailSheet isOpen onClose={onClose} title="Statistics" workflowActive onWorkflowClose={onClose}
    workflow={<>
      <WorkflowSheetHeader title="Statistics"/>
      <div className="space-y-5 pb-5" data-analytics-statistics>
        <div className="px-2 pt-2">
          <p className="text-xs font-medium text-muted-foreground">{sample} · {formatAnalyticsWindow(timeRange)}</p>
          <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums text-foreground" data-analytics-stats-total>{count('totalEmergencies')??'—'}</p>
          {isFetching&&<p className="mt-1 text-xs text-muted-foreground">Updating statistics…</p>}
          {!sourceReady&&<p className="mt-1 text-xs text-muted-foreground">Request data unavailable. Refresh statistics to try again.</p>}
        </div>
        <CopilotActionButton label="Explain these numbers" request={createAnalyticsStatisticsRequest({stats,requestSample,sourceReadiness,isFetching})} onBeforeOpen={onClose}/>
        <MetricGroup label="Request activity" rows={[
          {label:'Completed',value:count('completedEmergencies'),icon:CheckCircle2,tone:'success'},
          {label:'Timed requests',value:count('responseSampleSize'),icon:Clock3,tone:'primary'},
          {label:'Average response',value:sourceReady?formatResponseMinutes(stats?.avgResponseTime,stats?.responseSampleSize):null,icon:Clock3,tone:'warning'},
          {label:'Completion rate',value:sourceReady&&Number(stats?.totalEmergencies)>0?`${stats?.successRate}%`:null,icon:Activity,tone:'success'},
        ]}/>
        <MetricGroup label="Request status" rows={groupRows(requestsByStatus,false)} emptyLabel={sourceReady?'No status groups':'Request status unavailable'}/>
        <MetricGroup label="Case mix" rows={groupRows(emergencyTypes,true)} emptyLabel={sourceReady?'No case groups':'Case mix unavailable'}/>
        <MetricGroup label="Network" rows={[
          {label:'Facilities',value:sourceReadiness?.hospitals?formatMetricNumber(stats?.totalHospitals):null,icon:Hospital,tone:'primary'},
          {label:'Fleet',value:sourceReadiness?.ambulances?formatMetricNumber(stats?.totalAmbulances):null,...requestIdentity.ambulance},
        ]}/>
        <div className="flex gap-3 px-2 text-muted-foreground" role="note"><FileText className="mt-0.5 h-4 w-4 shrink-0"/><p className="text-xs leading-5">Report downloads are not available yet.</p></div>
      </div>
    </>}/>
};
