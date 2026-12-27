import { SignalPanel } from '../console/SignalPanel';
import React, { useMemo } from 'react';
import { AlertTriangle, Check, Clock, Mail, MailX, UserPlus, Users } from 'lucide-react';
import {
  getSubscriberIdentity,
  hasActiveSubscriberFilters,
} from '../pages/subscriptions/subscriptionPageModel';
import { ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { TABLET_FOCUS_RING, TabletCollectionPage } from './TabletCollectionPage';
import { titleCase } from './tabletFormatters';
import { formatRelativeTime } from '../../utils/activityUtils';

const subscriptionKpiOptions = [
  {
    id: 'all',
    color: 'hsl(var(--muted-foreground))',
    label: 'Subscribers',
    icon: Users,
    countKey: 'total',
    activeClass: 'bg-sky-500/10 text-sky-700 shadow-e2 dark:text-sky-200',
  },
  { id: 'active', label: 'Active', icon: Check, countKey: 'active', color: 'hsl(162 94% 24%)', activeClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200' },
  { id: 'unsubscribed', label: 'Unsubscribed', icon: MailX, countKey: 'unsubscribed', color: 'hsl(215 16% 47%)', activeClass: 'bg-muted/20 text-muted-foreground' },
  {
    id: 'pending',
    color: 'hsl(32 95% 44%)',
    label: 'Pending',
    icon: Clock,
    countKey: 'pending',
    activeClass: 'bg-amber-500/10 text-amber-700 shadow-e2 dark:text-amber-200',
  },
  {
    id: 'new',
    color: 'hsl(162 94% 24%)',
    label: 'New',
    icon: UserPlus,
    countKey: 'newUsers',
    activeClass: 'bg-emerald-500/10 text-emerald-700 shadow-e2 dark:text-emerald-200',
  },
];

const TabletSubscriptionNotices = ({ statsUnavailable, actionNotice }) => {
  if (!statsUnavailable && !actionNotice) return null;
  return (
    <div className="space-y-2">
      {statsUnavailable && (
        <p
          className="flex items-start gap-2 rounded-inner bg-amber-500/10 px-3 py-2 text-xs font-medium text-amber-900 dark:text-amber-100"
          role="status"
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          <span>Statistics are unavailable. Counts use the records currently shown.</span>
        </p>
      )}
      {actionNotice && (
        <p className="rounded-inner bg-muted/25 px-3 py-2 text-xs text-muted-foreground" role="status">
          {actionNotice}
        </p>
      )}
    </div>
  );
};

export const TabletSubscriptions = ({
  subscribers = [],
  stats = {},
  subscriberCount,
  statsUnavailable = false,
  denied = false,
  filters = {},
  setFilters,
  loading = false,
  isFetching = false,
  errorMessage = null,
  onRetry,
  onRefresh,
  onOpenFilters,
  filterSheetOpen = false,
  onViewAnalytics,
  actionNotice = '',
  focusedSubscriber,
  onFocusSubscriber,
  onView,
  selectionEnabled = false,
  selectedIds = [],
  onSelect,
  onSelectClick,
  onSelectAll,
  allSelected,
  someSelected,
  hasMore = false,
  onLoadMore,
  detail,
}) => {
  const activeKpi = filters.kpiFilter || 'all';
  const kpis = useMemo(() => subscriptionKpiOptions.map((option) => ({
    ...option,
    value: stats?.[option.countKey] == null ? null : Number(stats[option.countKey]),
  })), [stats]);

  const records = useMemo(() => subscribers.map((subscriber) => {
    const identity=getSubscriberIdentity(subscriber);
    const date = subscriber.subscription_date || subscriber.created_at;
    return {
      id: subscriber.id,
      source: subscriber,
      title: subscriber.email || 'Unknown subscriber',
      subtitle: date && Number.isFinite(Date.parse(date)) ? formatRelativeTime(date) : null,
      trailing: ['free','paid'].includes(subscriber.type) ? titleCase(subscriber.type) : null,
      statusMarker: identity.marker.icon,
      statusLabel: identity.marker.label,
      markerKey: identity.status,
      statusClass: ROW_IDENTITY_TONES[identity.marker.tone],
      icon: identity.category.icon,
      iconClass: ROW_IDENTITY_TONES[identity.category.tone],
    };
  }), [subscribers]);

  // This feed genuinely accumulates (id-keyed page map), so "Load more" is honest.
  const footer = hasMore ? (
    <button
      type="button"
      onClick={onLoadMore}
      disabled={loading || isFetching}
      className={`h-11 w-full rounded-button bg-foreground/[0.06] text-xs font-semibold text-foreground transition-all active:scale-[0.98] disabled:opacity-50 ${TABLET_FOCUS_RING}`}
    >
      {isFetching ? 'Loading subscribers...' : 'Load more'}
    </button>
  ) : null;

  return (
    <TabletCollectionPage
      canvas
      kpiWrap={false}
      headingSlot={<SignalPanel compact prominent loading={loading} signal={{ icon: Users, tone: 'muted', label: "Subscriber directory", headline: denied ? "Subscriber access unavailable" : errorMessage && !subscribers.length ? "Subscribers did not load" : `${subscriberCount ?? subscribers.length} ${(subscriberCount ?? subscribers.length) === 1 ? "subscriber" : "subscribers"}` }} toneClassMap={{ muted: 'text-muted-foreground' }} />}
      compactIdentity
      entityLabel="subscribers"
      statsLabel="Subscriber statistics"
      groupRecords={{ getDate: record => record.source.subscription_date || record.source.created_at, getStatus: record => record.statusLabel }}
      detail={detail}
      records={records}
      kpis={kpis}
      activeKpi={activeKpi}
      onKpiChange={(id) => setFilters?.((current) => ({ ...current, kpiFilter: id }))}
      kpiPinnedIds={['pending', 'new']}
      kpiImportance={{ all: 0, pending: 1, new: 2 }}
      loading={loading}
      isFetching={isFetching}
      error={denied ? null : errorMessage}
      onRetry={onRetry}
      onRefresh={onRefresh}
      searchValue={filters.search || ''}
      onSearchCommit={(value) => setFilters?.((current) => ({ ...current, search: value }))}
      searchPlaceholder="Search subscriber email..."
      onOpenFilters={onOpenFilters}
      filtersActive={hasActiveSubscriberFilters(filters)}
      filterSheetOpen={filterSheetOpen}
      onOpenAnalytics={onViewAnalytics}
      focusedId={focusedSubscriber?.id}
      onFocus={onFocusSubscriber}
      onOpen={onView}
      selectable={selectionEnabled}
      selectedIds={selectedIds}
      onToggleSelect={onSelect}
      onSelectClick={onSelectClick}
      onSelectAll={onSelectAll}
      allSelected={allSelected}
      someSelected={someSelected}
      emptyTitle={denied ? 'Subscriber access unavailable' : 'No subscribers found'}
      emptyBody={denied
        ? 'This account does not have access to subscriber records.'
        : 'Subscribers in this scope will appear here.'}
      countLabel={`${subscriberCount ?? subscribers.length} subscribers`}
      footer={footer}
      toolbarSlot={(
        <TabletSubscriptionNotices
          statsUnavailable={statsUnavailable}
          actionNotice={actionNotice}
        />
      )}
    />
  );
};

export default TabletSubscriptions;
