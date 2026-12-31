import React from 'react';
import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import { Newspaper } from 'lucide-react';
import { DirectoryDisclosure } from '../../console/DirectoryDisclosure';
import { getNewsSignal, getNewsCompactIdentity } from '../../pages/health-news/healthNewsPageModel';
import { formatRelativeTime } from '../../../utils/activityUtils';
import { RowTrailingValue, ROW_IDENTITY_TONES } from '../canon/GroupedList';
import {
  OverviewGroup,
  MobileListRow,
  SearchRow,
  SkeletonGroupPanel,
  UpdatingPillRow,
} from '../canon';
import {
  MobileListEmpty,
  MobileListEnd,
  MobileListLoadMore,
  MobileListLoadingMore,
} from '../MobileListStates';
import { MobileKPIStrip } from '../MobileKPIStrip';
import {
  categoryLabel,
} from './mobileHealthNewsModel';

export const MobileHealthNewsRow = ({ article, onOpen }) => {
  const category = article.category || 'general';
  const identity = getNewsCompactIdentity(category);
  const published = article.created_at && Number.isFinite(Date.parse(article.created_at)) ? article.created_at : null;

  return (
    <MobileListRow
      item={article}
      dataAttr="data-mobile-health-news-row"
      onOpen={onOpen}
      ariaLabel={[article.title || 'Untitled article',categoryLabel(category),published?'Published '+new Date(published).toLocaleString():null].filter(Boolean).join(', ')}
      orbClass={ROW_IDENTITY_TONES[identity.tone]}
      iconNode={<SpatialRecordGlyph kind="news" icon={identity.icon} size={38}/>} spatialIdentity iconSize={38}
      title={article.title || 'Untitled article'}
      roomy fadeOverflow titleClassName="!text-sm"
      trailing={<RowTrailingValue label={published ? `Published ${new Date(published).toLocaleString()}` : undefined}>{published ? formatRelativeTime(published) : null}</RowTrailingValue>}
      showStatusRail={false}
    />
  );
};

export const MobileHealthNewsList = ({
  activeKpi,
  activeArticle,
  stats,
  analyticsOpen,
  armed,
  articleGroups,
  displayArticles,
  errorMessage,
  filterSheetOpen,
  filters,
  hasFilter,
  hasMore,
  isBuffering,
  loading,
  newsKPIs,
  observerTarget,
  onOpenFilters,
  onRetry,
  onViewAnalytics,
  refetching,
  requestLoad,
  setActiveArticle,
  setFilters,
  showTopSectionLoading,
}) => {
  const lead=getNewsSignal({stats, news:displayArticles,kpiFilter:activeKpi,loadError:errorMessage,hasAny:displayArticles.length>0});
  return (
  <div className="relative z-10 space-y-3">
    <section className="px-4" data-mobile-canvas-gutter>
      <DirectoryDisclosure headline={showTopSectionLoading ? 'Loading health news…' : lead.headline} lead={showTopSectionLoading ? {label:'Loading',tone:'muted'} : lead} subhead="" hasFilter={hasFilter || Boolean(filters?.search) || activeKpi !== 'all'} findTitle="Find health news">
    <MobileKPIStrip
      loading={showTopSectionLoading}
      kpis={newsKPIs}
      activeKpi={activeKpi}
      onKpiClick={(id) => setFilters((previous) => ({ ...previous, kpiFilter: id }))}
    />

      <SearchRow
        placeholder="Search articles..."
        search={filters?.search || ''}
        onSearchCommit={(value) => setFilters((previous) => ({ ...previous, search: value }))}
        searchTestId="mobile-health-news-search"
        entityLabel="articles"
        onOpenFilters={onOpenFilters}
        filterSheetOpen={filterSheetOpen}
        hasFilter={hasFilter}
        onOpenStats={onViewAnalytics}
        statsOpen={analyticsOpen}
        statsLabel="Open analytics"
      />

      </DirectoryDisclosure>
    </section>
    <section className="px-4" data-mobile-canvas-gutter>
      <UpdatingPillRow show={(refetching || isBuffering) && !showTopSectionLoading} />

      <div className="mt-3 space-y-2" data-testid="mobile-health-news-activity-sheet">
        {errorMessage && displayArticles.length > 0 && (
          <div
            className="rounded-card bg-destructive/10 p-4 text-destructive"
            data-testid="mobile-health-news-degraded-state"
          >
            <p className="text-sm font-semibold">Health news did not refresh</p>
            <p className="mt-1 text-xs text-destructive/75">Showing the last loaded article rows.</p>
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

        {showTopSectionLoading ? (
          <SkeletonGroupPanel rows={6} />
        ) : (
          <div className="space-y-[18px]">
            {articleGroups.map((group) => (
              <OverviewGroup surface="page" key={group.key} label={group.label} count={group.items.length} items={group.items} frosted hairlineInset={62} isPinned={article=>article.id===activeArticle?.id} render={article=>(<MobileHealthNewsRow article={article} onOpen={setActiveArticle} />)}/>
            ))}
          </div>
        )}

        <div ref={observerTarget} className="min-h-[64px] flex flex-col items-center justify-center gap-2">
          {refetching && !showTopSectionLoading && hasMore && displayArticles.length > 0 && (
            <MobileListLoadingMore />
          )}
          {!loading && !refetching && hasMore && (
            <MobileListLoadMore armed={armed} onRequest={requestLoad} labelTone="plain" />
          )}
          {!loading && !hasMore && displayArticles.length > 0 && (
            <MobileListEnd label="End of article list" />
          )}
        </div>

        {errorMessage && displayArticles.length === 0 && !loading && !showTopSectionLoading && (
          <div data-testid="mobile-health-news-error-state">
            <MobileListEmpty
              icon={Newspaper}
              label="Health news could not load"
              reason="empty"
              hint="Try again before treating the published feed as clear."
              onRecover={onRetry}
              recoverLabel="Try again"
              labelTone="plain"
            />
          </div>
        )}

        {!errorMessage && displayArticles.length === 0 && !loading && !showTopSectionLoading && (
          <MobileListEmpty
            icon={Newspaper}
            label="No articles found"
            reason={filters?.search ? 'search' : hasFilter ? 'filtered' : 'empty'}
            hint={filters?.search
              ? `No articles match "${filters.search}".`
              : hasFilter
                ? 'Try clearing filters to see the full feed.'
                : 'Published health news will appear here when available.'}
            onRecover={(filters?.search || hasFilter)
              ? () => setFilters((previous) => ({ ...previous, search: '', kpiFilter: 'all' }))
              : undefined}
            recoverLabel={filters?.search ? 'Clear Search' : hasFilter ? 'Reset Filters' : undefined}
            labelTone="plain"
          />
        )}
      </div>
    </section>
  </div>
);
};
