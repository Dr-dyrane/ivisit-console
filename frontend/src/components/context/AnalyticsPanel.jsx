import React from 'react';
import { Activity, BarChart3 } from 'lucide-react';
import { formatAnalyticsWindow, formatMetricNumber } from '../analytics/AnalyticsSummaryPrimitives';
import { FinanceAction as Action } from './FinanceAction';
import { GroupPanel } from '../mobile/canon/GroupedList';

const getAudienceLabel = (role = {}) => role.isProvider ? 'Provider activity' : role.isSponsor ? 'Sponsor view' : role.isOrgAdmin ? 'Organization activity' : role.isAdmin ? 'Platform activity' : 'Available activity';

export const AnalyticsPanel = ({ analyticsContext = null }) => {
  const readiness = analyticsContext?.sourceReadiness || {};
  const requestSample = analyticsContext?.requestSample || {};
  const requestReady = Boolean(readiness.requests);
  const snapshotReady = Boolean(analyticsContext?.snapshotReady);
  const returnedRequestCount = Number.isFinite(Number(requestSample.returnedCount)) ? Number(requestSample.returnedCount) : Number(analyticsContext?.stats?.totalEmergencies) || 0;
  const audienceLabel = getAudienceLabel(analyticsContext?.roleContext || {});
  const windowLabel = formatAnalyticsWindow(analyticsContext?.snapshotTimeRange || analyticsContext?.timeRange);
  if (analyticsContext?.loading && !snapshotReady) return <p role="status" className="py-4 text-sm text-muted-foreground">Loading statistics…</p>;
  return <div className="space-y-5" data-analytics-quick-actions>
    <GroupPanel label="Analytics actions" count={null} frosted={false} surface="page">
      <Action icon={BarChart3} label="Stats" unavailable={!requestReady} reason={!requestReady ? 'Request statistics unavailable' : undefined} onClick={() => window.dispatchEvent(new CustomEvent('openAnalyticsModal'))}/>
    </GroupPanel>
    <div className="flex min-h-12 items-center gap-3 px-2 py-2" data-analytics-scope>
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-icon bg-sky-500/10 text-sky-700 dark:text-sky-200"><Activity className="h-4 w-4" aria-hidden="true"/></span>
      <span className="min-w-0 flex-1 text-sm font-medium">{audienceLabel}</span>
      <span className="text-xs text-muted-foreground">{windowLabel}</span>
    </div>
    {analyticsContext?.error || analyticsContext?.sourceIssueSummary ? <p role="status" className="px-2 text-sm text-amber-700 dark:text-amber-200">{analyticsContext.error || analyticsContext.sourceIssueSummary.title}{analyticsContext.sourceIssueSummary?.detail && <span className="block text-xs">{analyticsContext.sourceIssueSummary.detail}</span>}</p> : null}
    {requestReady && requestSample.complete !== true && <p role="status" className="px-2 text-xs text-amber-700 dark:text-amber-200">Latest {formatMetricNumber(returnedRequestCount)} requests · partial sample</p>}
  </div>;
};
