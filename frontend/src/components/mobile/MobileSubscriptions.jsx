import React from 'react';
import { SpatialRecordGlyph } from '../console/SpatialRecordGlyph';
import { DirectoryDisclosure } from '../console/DirectoryDisclosure';
import { AlertTriangle, MailX, Users } from 'lucide-react';
// LIST-type page, DIRECTORY expression. Subscriber writes and email commands remain fail-closed;
// visible selection changes local state only and its bulk command stays disabled.
// grammar:loadmore-append=page-owns-settled-page-accumulator
import { SearchRow, useSkeletonWarmup, UpdatingPillRow, OverviewGroup, MobileListRow, SkeletonGroupList } from './canon';
import { MobileKPIStrip } from './MobileKPIStrip';
import { getSubscriberIdentity } from '../pages/subscriptions/subscriptionPageModel';
import { RowTrailingValue, ROW_IDENTITY_TONES } from './canon/GroupedList';
import { MobileSelectionBar } from './MobileSelectionBar';
import { PullToRefresh } from './PullToRefresh';
import { MobilePageShell } from './MobilePageShell';
import {
  MobileListEnd,
  MobileListEmpty,
  MobileListLoadMore,
  MobileListLoadingMore,
} from './MobileListStates';
import { resolveVital } from '../../constants/vitalTracks';
import { formatRelativeTime } from '../../utils/activityUtils';
import { MobileSubscriptionDetailSheet } from './subscriptions/MobileSubscriptionDetailSheet';
import { MobileSubscriptionsAtlasLayer } from './subscriptions/MobileSubscriptionsAtlasLayer';
import {
  normalizeSubscriptionStatus,
  planLabel,
} from './subscriptions/mobileSubscriptionModel';
import { useMobileSubscriptionsController } from './subscriptions/useMobileSubscriptionsController';

export const MobileSubscriptions = ({
  subscribers = [],
  stats,
  statsUnavailable = false,
  filters,
  setFilters,
  onView,
  onRefresh,
  canManage = false,
  canRead = false,
  loading = false,
  isFetching = false,
  errorMessage = null,
  onRetry,
  onOpenFilters,
  onViewAnalytics,
  filterSheetOpen = false,
  analyticsOpen = false,
  actionNotice = '',
  selectionEnabled = false,
  selectedIds = [],
  onSelect,
  onSelectAll,
  hasMore = false,
  onLoadMore,
}) => {
  const warmingUp = useSkeletonWarmup();
  const controller = useMobileSubscriptionsController({
    subscribers,
    stats,
    filters,
    loading,
    isFetching,
    hasMore,
    onLoadMore,
    canManage,
    selectionEnabled,
    selectedIds,
    onSelect,
    warmingUp,
  });
  const handleOpenSubscriber = (subscriber) => controller.setActiveSubscriber(subscriber);

  const renderSubscriberRow = (subscriber) => {
    const status = normalizeSubscriptionStatus(subscriber);
    const vital = resolveVital('subscription', status);
    const welcomed = controller.welcomeEmailDistributes && subscriber.welcome_email_sent === true;
    const tier = ['free', 'paid'].includes(subscriber.type) ? planLabel(subscriber.type) : null;
    const date = subscriber.subscription_date || subscriber.created_at;
    const timestamp = date && Number.isFinite(Date.parse(date)) ? formatRelativeTime(date) : null;
    const identity=getSubscriberIdentity(subscriber);
    const Marker=identity.marker.icon;

    return (
      <MobileListRow
        item={subscriber}
        dataAttr="data-mobile-subscription-row"
        onOpen={handleOpenSubscriber}
        ariaLabel={[subscriber.email || 'Subscriber', vital?.pill?.label || status, tier, welcomed ? 'Welcome email recorded' : null, timestamp].filter(Boolean).join(', ')}
        roomy
        titleClassName="!text-sm"
        showStatusRail={false}
        fadeOverflow
        orbClass={ROW_IDENTITY_TONES[identity.category.tone]}
        iconNode={<SpatialRecordGlyph kind="subscriber" icon={identity.category.icon} size={38}/>} spatialIdentity iconSize={38}
        orbMarker={{status,label:identity.marker.label,className:ROW_IDENTITY_TONES[identity.marker.tone],icon:<Marker size={11} strokeWidth={2.7}/>}}
        title={subscriber.email || 'No email'}
        meta={timestamp}
        trailing={<RowTrailingValue primary>{tier}</RowTrailingValue>}
        selectable={controller.selectionActive}
        selected={controller.selectedIdSet.has(subscriber.id)}
        selectionMode={controller.selectionMode}
        onToggleSelect={(item) => onSelect?.(item.id, !controller.selectedIdSet.has(item.id))}
        onLongPress={(item) => onSelect?.(item.id, true)}
      />
    );
  };

  return (
    <PullToRefresh onRefresh={onRefresh}>
      <MobilePageShell
        animatePageLoad={false}
        contentClassName="relative min-h-[calc(100dvh-3rem)] overflow-hidden px-0 pb-32 pt-8 text-foreground"
      >
        <MobileSubscriptionsAtlasLayer />
        <div className="relative z-10 space-y-3">
          <section className="px-4" data-mobile-canvas-gutter>
            <DirectoryDisclosure headline={controller.showTopSectionLoading ? 'Loading subscribers…' : errorMessage && !controller.displaySubscribers.length ? 'Subscribers did not load' : `${controller.scopeCount ?? controller.displaySubscribers.length} ${(controller.scopeCount ?? controller.displaySubscribers.length) === 1 ? 'subscriber' : 'subscribers'}`} lead={{label:'Subscriber directory',tone:errorMessage && !controller.displaySubscribers.length ? 'danger' : 'muted'}} subhead="" hasFilter={controller.hasFilter || Boolean(filters?.search) || controller.activeKpi !== 'all'} findTitle="Find subscribers">
          <MobileKPIStrip
            loading={controller.showTopSectionLoading}
            kpis={controller.subscriberKPIs}
            activeKpi={controller.activeKpi}
            onKpiClick={(id) => setFilters((previous) => ({ ...previous, kpiFilter: id }))}
          />

            <SearchRow
              placeholder="Search subscribers..."
              search={filters?.search || ''}
              onSearchCommit={(value) => setFilters((previous) => ({ ...previous, search: value }))}
              entityLabel="subscribers"
              onOpenFilters={onOpenFilters}
              filterSheetOpen={filterSheetOpen}
              hasFilter={controller.hasFilter}
              onOpenStats={onViewAnalytics}
              statsOpen={analyticsOpen}
              statsLabel="Open subscriber analytics"
            />

            </DirectoryDisclosure>
          </section>
          <section className="px-4" data-mobile-canvas-gutter>
            <UpdatingPillRow
              show={(controller.refetching || controller.isBuffering) && !controller.showTopSectionLoading}
            />

            {statsUnavailable && (
              <p
                className="mt-3 flex items-start gap-2 rounded-inner bg-amber-500/10 px-4 py-3 text-sm font-medium text-amber-900 dark:text-amber-100"
                role="status"
                aria-live="polite"
              >
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Subscriber statistics are unavailable. Counts use the loaded rows; the list remains current.</span>
              </p>
            )}

            {actionNotice && (
              <p
                id="subscriptions-action-feedback"
                className="mt-3 rounded-inner bg-muted/40 px-4 py-3 text-sm font-medium text-muted-foreground"
                role="status"
                aria-live="polite"
              >
                {actionNotice}
              </p>
            )}

            <div className="mt-3 space-y-2">
              {controller.selectionActive && (
                <MobileSelectionBar
                  count={controller.selectedIdSet.size}
                  onSelectAll={() => onSelectAll?.(true)}
                  onClear={() => onSelectAll?.(false)}
                >
                  <button
                    type="button"
                    disabled
                    aria-label="Bulk subscriber changes unavailable"
                    title="Bulk subscriber changes unavailable"
                    className="flex h-8 w-8 items-center justify-center rounded-button bg-foreground/[0.06] text-muted-foreground opacity-50 dark:bg-white/[0.07]"
                  >
                    <MailX className="h-4 w-4" />
                  </button>
                </MobileSelectionBar>
              )}

              {errorMessage && controller.displaySubscribers.length > 0 && (
                <div
                  className="rounded-card bg-destructive/10 p-4 text-destructive"
                  data-testid="mobile-subscriptions-degraded-state"
                >
                  <p className="text-sm font-semibold">Subscribers did not refresh</p>
                  <p className="mt-1 text-xs text-destructive/75">Showing the last loaded subscriber rows.</p>
                  {onRetry && (
                    <button
                      type="button"
                      onClick={onRetry}
                      className="mt-3 h-9 rounded-inner bg-destructive/10 px-4 text-xs font-semibold text-destructive transition-colors hover:bg-destructive/15 active:scale-[0.96]"
                    >
                      Try again
                    </button>
                  )}
                </div>
              )}

              {controller.showTopSectionLoading ? (
                <SkeletonGroupList groups={2} rowsPerGroup={[3, 2]} trailing="timePill" />
              ) : (
                <div className="space-y-[18px]">
                  {controller.subscriberGroups.map((group) => (
                    <OverviewGroup surface="page" key={group.key} label={group.label} count={group.items.length} items={group.items} frosted hairlineInset={62} isPinned={subscriber=>subscriber.id===controller.activeSubscriber?.id||controller.selectedIdSet.has(subscriber.id)} render={subscriber=>(renderSubscriberRow(subscriber))}/>
                  ))}
                </div>
              )}

              <div
                ref={controller.observerTarget}
                className="min-h-[64px] flex flex-col items-center justify-center gap-2"
              >
                {controller.refetching && !controller.showTopSectionLoading && hasMore && controller.displaySubscribers.length > 0 && (
                  <MobileListLoadingMore />
                )}
                {!loading && !controller.refetching && hasMore && (
                  <MobileListLoadMore
                    armed={controller.armed}
                    onRequest={controller.requestLoad}
                    labelTone="plain"
                  />
                )}
                {!loading && !controller.refetching && !controller.showTopSectionLoading && !hasMore && controller.displaySubscribers.length > 0 && (
                  <MobileListEnd label="End of subscriber list" />
                )}
              </div>

              {controller.displaySubscribers.length === 0 && !loading && !controller.showTopSectionLoading && (
                <MobileListEmpty
                  icon={Users}
                  label={errorMessage ? 'Subscribers did not load' : 'No subscribers found'}
                  reason={filters?.search ? 'search' : controller.hasFilter || controller.kpiEmptyCause ? 'filtered' : 'empty'}
                  hint={errorMessage
                    ? 'Try again before treating the list as empty.'
                    : filters?.search
                      ? `No subscribers match "${filters.search}".`
                      : controller.hasFilter
                        ? 'Try clearing filters to see every subscriber.'
                        : controller.kpiEmptyCause
                          ? `No subscribers in the ${controller.activeKpiLabel} scope.`
                          : 'Subscribers will appear here once they register.'}
                  onRecover={!errorMessage && (filters?.search || controller.hasFilter || controller.kpiEmptyCause)
                    ? () => setFilters((previous) => ({
                      ...previous,
                      search: '',
                      kpiFilter: 'all',
                      status: [],
                      type: [],
                      welcomeEmailSent: '',
                      dateRange: 'all',
                    }))
                    : errorMessage ? onRetry : undefined}
                  recoverLabel={!errorMessage && filters?.search
                    ? 'Clear Search'
                    : !errorMessage && controller.hasFilter
                      ? 'Reset Filters'
                      : !errorMessage && controller.kpiEmptyCause
                        ? 'Show all subscribers'
                        : errorMessage ? 'Try again' : undefined}
                  labelTone="plain"
                />
              )}
            </div>
          </section>
        </div>

        <MobileSubscriptionDetailSheet
          activeSubscriber={subscribers.find(subscriber=>subscriber.id===controller.activeSubscriber?.id)}
          canRead={canRead}
          onClose={() => controller.setActiveSubscriber(null)}
        />
      </MobilePageShell>
    </PullToRefresh>
  );
};
