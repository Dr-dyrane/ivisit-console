import React from 'react';
import { Activity, AlertTriangle, BarChart3 } from 'lucide-react';
import { SignalEyebrow, SignalPanel } from '../console/SignalPanel';
import { MobileHeading } from '../mobile/canon/MobileHero';
import { ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { MobileKPIStrip } from '../mobile/MobileKPIStrip';
import { UpdatingPill } from '../mobile/canon/Loading';
import { formatAnalyticsWindow, formatMetricNumber, formatResponseMinutes } from './AnalyticsSummaryPrimitives';
import { getAnalyticsAudienceLabel, getAnalyticsSignal } from '../pages/analytics/analyticsDesktopModel';

export const analyticsSignalTones = {
  ...ROW_IDENTITY_TONES,
  clear: ROW_IDENTITY_TONES.success,
};

export function getAnalyticsOverviewSignal({stats, requestSample, sourceReadiness, roleContext, snapshotTimeRange, timeRange, loadError, snapshotReady}) {
  const totalRequests = Number(stats?.totalEmergencies) || 0;
  return getAnalyticsSignal({
    failedEmpty: Boolean(loadError) && !snapshotReady,
    requestSourceReady: Boolean(sourceReadiness?.requests),
    audienceLabel: getAnalyticsAudienceLabel(roleContext),
    totalRequests,
    completedRequests: Number(stats?.completedEmergencies) || 0,
    returnedRequestCount: requestSample?.returnedCount != null ? Number(requestSample.returnedCount) : totalRequests,
    requestSampleComplete: requestSample?.complete === true,
    windowLabel: formatAnalyticsWindow(snapshotTimeRange || timeRange),
    icons: {alert: AlertTriangle, activity: Activity},
  });
}

// These measurements describe the selected reporting window, not filter it.
export const getAnalyticsHeadlineMetrics = ({stats, requestSample, sourceReadiness={}}) => ([
  {id:'requests', label:requestSample?.complete === true ? 'Requests' : 'Loaded requests', value:formatMetricNumber(stats?.totalEmergencies), color:'hsl(199 89% 48%)', available:sourceReadiness.requests},
  {id:'completed', label:'Completed', value:formatMetricNumber(stats?.completedEmergencies), color:'hsl(160 84% 39%)', available:sourceReadiness.requests},
  {id:'response', label:'Avg response', value:formatResponseMinutes(stats?.avgResponseTime, stats?.responseSampleSize), color:'hsl(38 92% 50%)', available:sourceReadiness.requests},
  {id:'facilities', label:'Facilities', value:formatMetricNumber(stats?.totalHospitals), color:'hsl(263 70% 58%)', available:sourceReadiness.hospitals},
].filter(metric => metric.available));

export const AnalyticsOverviewHeading = ({phone=false,signal,loading,isFetching,metrics,onOpenDetails,children}) => {
  const statsButton = <button type="button" onClick={onOpenDetails} aria-label="View analytics statistics" className="surface-control inline-flex min-h-11 shrink-0 items-center gap-2 rounded-pill px-3 text-xs font-medium text-foreground transition-colors hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-current"><BarChart3 className="h-4 w-4" aria-hidden="true"/>Stats</button>;
  const eyebrow = <SignalEyebrow quiet label={loading?'Statistics':signal.label} icon={loading?BarChart3:signal.icon} className={`inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-xs font-semibold ${analyticsSignalTones[loading?'muted':signal.tone] || analyticsSignalTones.muted}`}/>;
  const metricRail = <MobileKPIStrip interactive={false} kpis={metrics} loading={loading} loadingCount={4} ariaLabel="Statistics summary" animateOnMount={false} wrap={!phone} dataAttr="data-analytics-metric"/>;
  if(phone) return <div data-analytics-overview>
    <MobileHeading title={loading?'Loading statistics…':signal.headline} prominent hideSummary={!signal.subhead||loading} summary={signal.subhead} leading={<div className="flex flex-wrap items-center justify-between gap-2">{eyebrow}{isFetching&&!loading&&<UpdatingPill/>}</div>} />
    {metricRail}
    <div className="flex items-center gap-2 px-4 pb-3">{children}<div className="ml-auto">{statsButton}</div></div>
  </div>;
  return <div data-analytics-overview>
    <SignalPanel compact prominent signal={loading?{icon:BarChart3,label:'Statistics',headline:'Loading statistics…',tone:'muted'}:signal} loading={false} toneClassMap={analyticsSignalTones}>
      {isFetching&&!loading&&<div className="mt-2"><UpdatingPill/></div>}
    </SignalPanel>
    {metricRail}
    <div className="flex min-w-0 flex-wrap items-center gap-2 px-3 pb-3">{children}<div className="ml-auto">{statsButton}</div></div>
  </div>;
};
