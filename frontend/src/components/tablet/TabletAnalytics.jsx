import React, { useMemo } from 'react';
import {
  AlertTriangle,
  Minus,
  RefreshCw,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  AnalyticsTimeRangeControl,
  formatMetricNumber,
  getVolumeComparison,
} from '../analytics/AnalyticsSummaryPrimitives';
import {
  AnalyticsBreakdownsSection,
  AnalyticsEvidenceSections,
  AnalyticsTrendSection,
  AnalyticsWorkSkeleton,
} from '../pages/analytics/AnalyticsDesktopSections';
import { TABLET_FOCUS_RING } from './TabletCollectionPage';
import { getAnalyticsCapacityPresentation } from '../pages/analytics/analyticsCapacityModel';
import { TabletPageShell } from './TabletPageShell';
import { AnalyticsOverviewHeading, getAnalyticsHeadlineMetrics, getAnalyticsOverviewSignal } from '../analytics/AnalyticsOverviewHeading';
import { SectionHeading } from '../ui/SectionHeading';

export const TabletAnalytics = ({
  detail,
  stats,
  requestSample,
  timeRange,
  windowLabel,
  onTimeRangeChange,
  onOpenDetails,
  roleContext,
  snapshotTimeRange,
  onRefresh,
  requestsByDay,
  requestsByStatus,
  emergencyTypes,
  hospitalCapacity,
  subscriptionStats,
  financeSummary,
  sourceReadiness,
  canReadSubscriptionAnalytics,
  canReadFinanceAnalytics,
  isLoading,
  isFetching,
  snapshotReady,
  loadError,
  statusBanners,
}) => {
  const loadingWorkspace = Boolean(isLoading) && !snapshotReady;
  const failedEmpty = Boolean(loadError) && !snapshotReady;
  const requestSourceReady = Boolean(sourceReadiness?.requests);
  const requestSampleComplete = requestSample?.complete === true;
  const returnedRequestCount = Number.isFinite(Number(requestSample?.returnedCount))
    ? Number(requestSample.returnedCount)
    : Number(stats?.totalEmergencies) || 0;
  const volumeComparison = useMemo(() => getVolumeComparison(requestsByDay), [requestsByDay]);
  const capacityPresentation = useMemo(() => getAnalyticsCapacityPresentation({
    sourceReady: sourceReadiness?.hospitalCapacity,
    capacity: hospitalCapacity,
  }), [hospitalCapacity, sourceReadiness?.hospitalCapacity]);
  const TrendIcon = volumeComparison?.direction === 'up'
    ? TrendingUp
    : volumeComparison?.direction === 'down'
      ? TrendingDown
      : Minus;

  const signal = getAnalyticsOverviewSignal({stats,requestSample,sourceReadiness,roleContext,snapshotTimeRange,timeRange,loadError,snapshotReady});
  const metrics = getAnalyticsHeadlineMetrics({stats,requestSample,sourceReadiness});
  return (
    <TabletPageShell detail={detail}>
      <div className="flex h-full min-h-0 flex-col gap-3">
        <AnalyticsOverviewHeading signal={signal} metrics={metrics} loading={loadingWorkspace} isFetching={isFetching} onOpenDetails={onOpenDetails}>
          <AnalyticsTimeRangeControl value={timeRange} onChange={onTimeRangeChange} />
          <button
            type="button"
            onClick={onRefresh}
            disabled={isFetching}
            className={`surface-control flex h-11 w-11 shrink-0 items-center justify-center rounded-button text-muted-foreground active:scale-95 disabled:opacity-50 ${TABLET_FOCUS_RING}`}
            aria-label={isFetching ? 'Refreshing statistics' : 'Refresh statistics'}
          >
            <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`}/>
          </button>
        </AnalyticsOverviewHeading>
        <section className="flex min-h-0 flex-1 flex-col overflow-hidden px-3">
          <div className="shrink-0 pb-3">
            <SectionHeading as="h2">Request activity</SectionHeading>
            <p className="mt-1 text-xs text-muted-foreground">{requestSampleComplete?'Selected reporting window':`Latest ${formatMetricNumber(returnedRequestCount)} requests`}</p>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto pb-3 no-scrollbar">
            {statusBanners}
            {loadingWorkspace ? (
              <AnalyticsWorkSkeleton />
            ) : failedEmpty ? (
              <div className="flex min-h-[260px] flex-col items-center justify-center px-8 text-center">
                <AlertTriangle className="h-8 w-8 text-destructive/70" />
                <p className="mt-3 text-sm font-semibold text-foreground">Statistics did not load</p>
                <button type="button" onClick={onRefresh} className={`mt-4 h-11 rounded-button bg-foreground px-4 text-xs font-semibold text-background active:scale-95 ${TABLET_FOCUS_RING}`}>
                  Retry
                </button>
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
        </section>
      </div>
    </TabletPageShell>
  );
};

export default TabletAnalytics;
