import React, { useMemo } from 'react';
import {
  Activity,
  CheckCircle2,
  Clock3,
  Hospital,
  RefreshCw,
  AlertTriangle,
  Minus,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  AnalyticsTimeRangeControl,
  formatAnalyticsWindow,
  formatMetricNumber,
  formatResponseMinutes,
  getVolumeComparison,
} from '../../analytics/AnalyticsSummaryPrimitives';
import { ActivitySheet } from '../../console/ActivitySheet';
import { AnalyticsOverviewHeading, getAnalyticsHeadlineMetrics, getAnalyticsOverviewSignal } from '../../analytics/AnalyticsOverviewHeading';
import { WorkspaceStage } from '../../console/WorkspaceStage';
import { AnalyticsDetailRail } from './AnalyticsDetailRail';
import {
  AnalyticsBreakdownsSection,
  AnalyticsEvidenceSections,
  AnalyticsTrendSection,
  AnalyticsWorkSkeleton,
} from './AnalyticsDesktopSections';
import {
  getAnalyticsAudienceLabel,
  getAnalyticsPagination,
} from './analyticsDesktopModel';
import { getAnalyticsCapacityPresentation } from './analyticsCapacityModel';

export const getAnalyticsDetailRailProps = ({
  stats,
  requestSample,
  dataWindow,
  roleContext,
  sourceReadiness,
  dominantType,
  isLoading,
  isFetching,
}) => {
  const requestSourceReady = Boolean(sourceReadiness?.requests);
  const totalRequests = Number(stats?.totalEmergencies) || 0;
  const completedRequests = Number(stats?.completedEmergencies) || 0;
  const responseSampleSize = Number(stats?.responseSampleSize) || 0;
  const requestSampleComplete = requestSample?.complete === true;
  const returnedRequestCount = Number.isFinite(Number(requestSample?.returnedCount))
    ? Number(requestSample.returnedCount)
    : totalRequests;
  const requestMetricLabel = requestSampleComplete
    ? 'Requests'
    : `Latest ${formatMetricNumber(returnedRequestCount)} requests`;

  return {
    isLoading,
    isFetching,
    windowLabel: formatAnalyticsWindow(dataWindow),
    audienceLabel: getAnalyticsAudienceLabel(roleContext),
    metricItems: [
      {
        id: 'requests',
        icon: Activity,
        label: requestMetricLabel,
        value: formatMetricNumber(totalRequests),
        available: requestSourceReady,
        priority: 0,
        toneClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-200',
      },
      {
        id: 'completed',
        icon: CheckCircle2,
        label: 'Completed',
        value: formatMetricNumber(completedRequests),
        available: requestSourceReady,
        priority: 1,
        toneClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200',
      },
      {
        id: 'average-response',
        icon: Clock3,
        label: 'Average response',
        value: formatResponseMinutes(stats?.avgResponseTime, responseSampleSize),
        available: requestSourceReady && responseSampleSize > 0,
        priority: 2,
        toneClass: 'bg-amber-500/10 text-amber-800 dark:text-amber-200',
      },
      {
        id: 'facilities',
        icon: Hospital,
        label: 'Facilities',
        value: formatMetricNumber(stats?.totalHospitals),
        available: responseSampleSize === 0 && Boolean(sourceReadiness?.hospitals),
        priority: 3,
        toneClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-200',
      },
    ],
    stats,
    requestSample,
    sourceReadiness,
    dominantType,
  };
};

export const AnalyticsDesktopWorkspace = ({
  stats,
  requestSample,
  timeRange,
  dataTimeRange,
  onTimeRangeChange,
  onOpenDetails,
  onRefresh,
  requestsByDay,
  requestsByStatus,
  emergencyTypes,
  dominantType,
  hospitalCapacity,
  subscriptionStats,
  financeSummary,
  roleContext,
  sourceReadiness,
  canReadSubscriptionAnalytics,
  canReadFinanceAnalytics,
  isLoading,
  isFetching,
  snapshotReady,
  loadError,
  moduleRailItems,
  routingPath,
  onRailNavigate,
  statusBanners,
}) => {
  const dataWindow = dataTimeRange || timeRange;
  const detailRailProps = getAnalyticsDetailRailProps({
    stats,
    requestSample,
    dataWindow,
    roleContext,
    sourceReadiness,
    dominantType,
    isLoading: Boolean(isLoading) && !snapshotReady,
    isFetching,
  });
  const { windowLabel, audienceLabel, metricItems } = detailRailProps;
  const requestSourceReady = Boolean(sourceReadiness?.requests);
  const totalRequests = Number(stats?.totalEmergencies) || 0;
  const completedRequests = Number(stats?.completedEmergencies) || 0;
  const requestSampleComplete = requestSample?.complete === true;
  const returnedRequestCount = Number.isFinite(Number(requestSample?.returnedCount))
    ? Number(requestSample.returnedCount)
    : totalRequests;
  const failedEmpty = Boolean(loadError) && !snapshotReady;
  const loadingWorkspace = Boolean(isLoading) && !snapshotReady;
  const volumeComparison = useMemo(() => getVolumeComparison(requestsByDay), [requestsByDay]);
  const analyticsPagination = useMemo(() => getAnalyticsPagination(dataWindow), [dataWindow]);

  const signal = getAnalyticsOverviewSignal({stats, requestSample, sourceReadiness, roleContext, snapshotTimeRange:dataWindow, timeRange, loadError, snapshotReady});
  const metrics = getAnalyticsHeadlineMetrics({stats, requestSample, sourceReadiness});
  const TrendIcon = volumeComparison?.direction === 'up'
    ? TrendingUp
    : volumeComparison?.direction === 'down'
      ? TrendingDown
      : Minus;
  const capacityPresentation = getAnalyticsCapacityPresentation({
    sourceReady: sourceReadiness?.hospitalCapacity,
    capacity: hospitalCapacity,
  });

  return (
    <WorkspaceStage
      moduleRailItems={moduleRailItems}
      activePath="/analytics"
      routingPath={routingPath}
      onRailNavigate={onRailNavigate}
      rail={(
        <AnalyticsDetailRail {...detailRailProps} />
      )}
    >
      <AnalyticsOverviewHeading signal={signal} metrics={metrics} loading={loadingWorkspace} isFetching={isFetching} onOpenDetails={onOpenDetails}>
        <AnalyticsTimeRangeControl value={timeRange} onChange={onTimeRangeChange} />
        <button type="button" onClick={onRefresh} disabled={isFetching} aria-label="Refresh statistics" className="surface-control inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-button text-muted-foreground disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-current"><RefreshCw className={`h-4 w-4 ${isFetching?'animate-spin':''}`}/></button>
      </AnalyticsOverviewHeading>
      <ActivitySheet
        canvas
        hideCountWhenSinglePage
        loading={loadingWorkspace}
        isFetching={isFetching}
        failedEmpty={failedEmpty}
        pagination={analyticsPagination}
        itemNoun="days reviewed"
        loadingLabel="Loading activity"
        toolbar={(
          <div className="px-3" data-testid="analytics-workspace-toolbar">
            <h2 data-section-heading className="text-base font-bold text-foreground">Request activity</h2>
            <p className="mt-1 text-xs text-muted-foreground">{requestSampleComplete?'Selected reporting window':'Latest loaded requests only'}</p>
          </div>
        )}
        errorBanner={(
          <>
            {statusBanners}
            {requestSourceReady && !requestSampleComplete && (
              <div
                data-testid="analytics-request-sample-state"
                role="status"
                className="mt-3 rounded-inner bg-amber-500/10 px-4 py-3 text-sm text-amber-900 shadow-e2 dark:text-amber-200"
              >
                <p className="font-semibold">Latest {formatMetricNumber(returnedRequestCount)} requests</p>
                <p className="mt-1 text-xs text-amber-800/75 dark:text-amber-100/70">
                  Completed, response, trend, and breakdown values use this partial set.
                </p>
              </div>
            )}
          </>
        )}
      >
        {loadingWorkspace ? (
          <AnalyticsWorkSkeleton />
        ) : (
          <div
            className="mt-3 min-h-0 flex-1 overflow-y-auto px-3 pb-3 no-scrollbar"
            data-testid="analytics-work-surface"
          >
            {failedEmpty ? (
              <div className="flex min-h-[240px] flex-col items-center justify-center text-center">
                <AlertTriangle className="h-9 w-9 text-destructive/70" />
                <h3 className="mt-4 text-base font-semibold text-foreground">Statistics did not load</h3>
                <p className="mt-2 max-w-md text-sm text-muted-foreground">Try again to review activity for this time window.</p>
              </div>
            ) : (
              <>
                <AnalyticsTrendSection
                  requestSourceReady={requestSourceReady}
                  requestsByDay={requestsByDay}
                  windowLabel={windowLabel}
                  volumeComparison={volumeComparison}
                  TrendIcon={TrendIcon}
                />
                <AnalyticsBreakdownsSection
                  requestSourceReady={requestSourceReady}
                  requestsByStatus={requestsByStatus}
                  emergencyTypes={emergencyTypes}
                />
                <AnalyticsEvidenceSections
                  stats={stats}
                  sourceReadiness={sourceReadiness}
                  capacityPresentation={capacityPresentation}
                  canReadSubscriptionAnalytics={canReadSubscriptionAnalytics}
                  subscriptionStats={subscriptionStats}
                  canReadFinanceAnalytics={canReadFinanceAnalytics}
                  financeSummary={financeSummary}
                  windowLabel={windowLabel}
                />
              </>
            )}
          </div>
        )}
      </ActivitySheet>
    </WorkspaceStage>
  );
};
