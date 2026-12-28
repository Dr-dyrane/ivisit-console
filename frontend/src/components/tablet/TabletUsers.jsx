import React, { useMemo } from 'react';
import { Check, X, Plus } from 'lucide-react';
import { Button } from '../ui/button';
import { formatRelativeTime } from '../../utils/activityUtils';
import {
  getProviderTypeIcon,
  getUserInitials,
  getUsersKpiCount,
  getUsersProjection,
  getUserRowContext,
  hasActiveUserFilters,
  PINNED_USERS_KPI_IDS,
  USERS_KPI_IMPORTANCE,
  USERS_KPI_OPTIONS,
} from '../pages/users/usersPageModel';
import { TabletCollectionPage } from './TabletCollectionPage';
import { TabletPaginationFooter } from './TabletCollectionControls';

export const TabletUsers = ({
  users = [],
  statistics,
  onInvite,
  statisticsError,
  loading = false,
  isFetching = false,
  errorMessage,
  filters = {},
  kpiFilter = 'all',
  setKpiFilter,
  focusedUser,
  onFocus,
  onView,
  onRefresh,
  onRetry,
  onSearchCommit,
  onOpenFilters,
  onViewAnalytics,
  filterSheetOpen = false,
  selectable = false,
  selectedIds = [],
  allSelected = false,
  someSelected = false,
  onToggleSelect,
  onSelectClick,
  onSelectAll,
  pagination,
  detail,
}) => {
  const kpis = useMemo(() => !statistics || statisticsError ? [] : USERS_KPI_OPTIONS.map((option) => {
    const exactCount = getUsersKpiCount(option.id, statistics);
    return { ...option, value: exactCount };
  }), [statistics, statisticsError]);

  const records = useMemo(() => users.map((user) => {
    const projection = getUsersProjection(user);
    const TypeIcon = getProviderTypeIcon(projection.providerType);

    return {
      id: user.id,
      source: user,
      title: projection.name,
      subtitle: getUserRowContext(user),
      trailing: projection.joined ? formatRelativeTime(projection.joined) : null,
      trailingPrimary: false,
      statusLabel: projection.verified ? 'Verified' : 'Unverified',
      statusMarker: projection.verified ? Check : X,
      statusClass: projection.verified ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-200' : 'bg-muted text-muted-foreground',
      avatarUrl: (user.avatar_url||user.image_uri||undefined), avatarInitials: getUserInitials(projection.name),
      icon: TypeIcon,
      initials: getUserInitials(projection.name),
      iconClass: projection.roleMeta.tone,
    };
  }), [users]);

  const totalCount = pagination?.totalCount;
  const hasFilter = hasActiveUserFilters(filters);

  return (
    <TabletCollectionPage
      detail={detail}
      records={records}
      canvas
      compactIdentity
      directorySignal={{label:statisticsError?"Totals unavailable":"Directory",tone:errorMessage?"danger":statisticsError?"warning":"muted",headline:errorMessage?"Users did not load":statisticsError?"User totals unavailable":Number.isFinite(totalCount)?`${totalCount} ${totalCount===1?"user":"users"}`:"User count unavailable"}}
      scopeControl={onInvite?<Button variant="navbar" size="icon" aria-label="Invite user" title="Invite user" onClick={onInvite}><Plus className="h-4 w-4"/></Button>:null}
      kpis={kpis}
      activeKpi={kpiFilter}
      onKpiChange={setKpiFilter}
      kpiPinnedIds={PINNED_USERS_KPI_IDS}
      kpiImportance={USERS_KPI_IMPORTANCE}
      loading={loading}
      isFetching={isFetching}
      error={errorMessage}
      onRetry={onRetry}
      onRefresh={onRefresh}
      searchValue={filters.search || ''}
      onSearchCommit={onSearchCommit}
      searchPlaceholder="Search name, email, or role..."
      onOpenFilters={onOpenFilters}
      filtersActive={hasFilter}
      filterSheetOpen={filterSheetOpen}
      onOpenAnalytics={onViewAnalytics}
      focusedId={focusedUser?.id}
      onFocus={onFocus}
      onOpen={onView}
      selectable={selectable}
      selectedIds={selectedIds}
      onToggleSelect={onToggleSelect}
      onSelectClick={onSelectClick}
      onSelectAll={onSelectAll}
      scrollResetKey={pagination?.currentPage}
      allSelected={allSelected}
      someSelected={someSelected}
      emptyTitle={hasFilter ? 'No matching users' : 'No users yet'}
      emptyBody={hasFilter
        ? 'Change the current filters or search again.'
        : 'Users in this scope will appear here.'}
      countLabel={Number.isFinite(totalCount) ? `${totalCount} users` : "Users"}
      toolbarSlot={statisticsError ? (
        <p className="truncate text-xs font-medium text-amber-700 dark:text-amber-200">
          User totals are unavailable. Visible records remain available.
        </p>
      ) : null}
      footer={pagination?.totalPages > 1
        ? <TabletPaginationFooter pagination={pagination} loading={loading || isFetching} />
        : null}
    />
  );
};

export default TabletUsers;
