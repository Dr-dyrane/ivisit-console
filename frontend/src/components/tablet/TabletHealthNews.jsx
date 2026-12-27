import { MobileHeading } from '../mobile/canon';
import { SignalEyebrow } from '../console/SignalPanel';
import React, { useMemo } from 'react';
import { FileCheck } from 'lucide-react';
import { HealthNewsProjectionStatsNotice } from '../pages/health-news/HealthNewsProjectionStatsNotice';
import {
  buildVisibleHealthNewsStats,
  getNewsSignal, NEWS_KPI_COLORS, newsToneClass,
  getStateCount,
  getStatusMeta,
  hasAppliedFilters,
  NEWS_KPI_IMPORTANCE,
  NEWS_FEED_KPI_OPTIONS,
  PINNED_NEWS_KPI_IDS,
} from '../pages/health-news/healthNewsPageModel';
import { formatRelativeTime } from '../../utils/activityUtils';
import { categoryLabel } from '../../utils/recordCategoryLabels';
import { TabletCollectionPage } from './TabletCollectionPage';
import { TabletPaginationFooter } from './TabletCollectionControls';

export const TabletHealthNews = ({
  articles = [],
  stats,
  statsUnavailable = false,
  loading = false,
  isFetching = false,
  errorMessage,
  filters = {},
  kpiFilter = 'all',
  setKpiFilter,
  focusedNews,
  onFocus,
  onView,
  onRefresh,
  onRetry,
  onSearchCommit,
  onOpenFilters,
  onViewAnalytics,
  filterSheetOpen = false,
  pagination,
  detail,
}) => {
  const visibleStats = useMemo(() => (
    statsUnavailable
      ? buildVisibleHealthNewsStats(articles, stats?.reason)
      : stats
  ), [articles, stats, statsUnavailable]);

  const kpis = useMemo(() => NEWS_FEED_KPI_OPTIONS.map((option) => ({
    ...option,
    color: NEWS_KPI_COLORS[option.id],
    value: getStateCount({ id: option.id, stats: visibleStats, news: articles }),
  })), [articles, visibleStats]);

  const records = useMemo(() => articles.map((article) => {
    const status = getStatusMeta(article.published);
    const source = article.source_host || article.source || 'Unknown source';
    const category = article.category || 'General';

    return {
      id: article.id,
      source: article,
      title: article.title || 'Untitled article',
      subtitle: source,
      trailing: formatRelativeTime(article.created_at),
      trailingPrimary: false,
      groupLabel: categoryLabel(category),
      statusLabel: status.label,
      statusClass: status.tone,
      icon: FileCheck,
      iconClass: status.tone,
    };
  }), [articles]);

  const lead=getNewsSignal({stats:visibleStats, news:articles,kpiFilter,loadError:errorMessage,hasAny:articles.length>0});
  const totalCount = Number(pagination?.totalCount);

  return (
    <TabletCollectionPage
      compactIdentity canvas kpiWrap={false}
      headingSlot={<MobileHeading title={loading?"Loading…":lead.headline} prominent hideSummary leading={<SignalEyebrow quiet label={lead.label} icon={lead.icon} className={`inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-xs font-semibold ${newsToneClass[lead.tone]}`}/>}/>}
      entityLabel="articles"
      statsLabel="News statistics"
      groupRecords={{ getDate: record => record.source.created_at, getStatus: record => record.groupLabel }}
      detail={detail}
      records={records}
      kpis={kpis}
      activeKpi={kpiFilter}
      onKpiChange={setKpiFilter}
      kpiPinnedIds={PINNED_NEWS_KPI_IDS}
      kpiImportance={NEWS_KPI_IMPORTANCE}
      loading={loading}
      isFetching={isFetching}
      error={errorMessage}
      onRetry={onRetry}
      onRefresh={onRefresh}
      searchValue={filters.search || ''}
      onSearchCommit={onSearchCommit}
      searchPlaceholder="Search title, source, or category..."
      onOpenFilters={onOpenFilters}
      filtersActive={hasAppliedFilters(filters, kpiFilter)}
      filterSheetOpen={filterSheetOpen}
      onOpenAnalytics={onViewAnalytics}
      focusedId={focusedNews?.id}
      onFocus={onFocus}
      onOpen={onView}
      scrollResetKey={pagination?.currentPage}
      emptyTitle={hasAppliedFilters(filters, kpiFilter) ? 'No matching articles' : 'No published articles'}
      emptyBody={hasAppliedFilters(filters, kpiFilter)
        ? 'Change the current filters or search a different source.'
        : 'Published health news will appear here when available.'}
      countLabel={`${Number.isFinite(totalCount) ? totalCount : articles.length} articles`}
      toolbarSlot={statsUnavailable ? <HealthNewsProjectionStatsNotice /> : null}
      footer={pagination?.totalPages > 1
        ? <TabletPaginationFooter pagination={pagination} loading={loading || isFetching} />
        : null}
    />
  );
};

export default TabletHealthNews;
