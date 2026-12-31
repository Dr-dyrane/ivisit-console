import React, { useMemo } from 'react';
import { AlertCircle, UserRound } from 'lucide-react';
import {
  REQUEST_SERVICE_ICON_MAP,
  getRequestAvatarClass,
  getRequestKpiCount,
  getRequestProjection,
  getRequestStatusMeta,
  hasActiveRequestFilters,
} from '../pages/requests/requestPageModel';
import { formatRequestDayTime } from '../../utils/requestDisplay';
import { buildEmergencyLifecyclePresentation } from '../pages/requests/emergencyLifecyclePresentation';
import { MOBILE_REQUEST_KPIS } from '../mobile/requests/mobileEmergencyModel';
import { TabletCollectionPage } from './TabletCollectionPage';
import { TabletPaginationFooter } from './TabletCollectionControls';

export const TabletEmergency = ({
  emergencies = [],
  loading = false,
  isFetching = false,
  statistics,
  filters = {},
  setFilters,
  onView,
  onRefresh,
  onViewAnalytics,
  onOpenFilters,
  filterSheetOpen = false,
  pagination,
  loadError,
  onRetry,
  kpiFilter = 'all',
  setKpiFilter,
  selectionEnabled = false,
  selectedIds = [],
  onSelect,
  onSelectClick,
  onSelectAll,
  onFocusRequest,
  focusedRequest,
  includeMine = false,
  detail,
}) => {
  const kpis = useMemo(() => MOBILE_REQUEST_KPIS
    .filter((option) => includeMine || option.id !== 'mine')
    .map((option) => ({
      ...option,
      value: getRequestKpiCount({ id: option.id, stats: statistics, requests: emergencies }),
    })), [emergencies, includeMine, statistics]);

  const records = useMemo(() => emergencies.map((request) => {
    const projection = getRequestProjection(request);
    const lifecycle = buildEmergencyLifecyclePresentation(request);
    const status = getRequestStatusMeta(request, lifecycle);
    const Icon = REQUEST_SERVICE_ICON_MAP[projection.serviceDisplay.type] || AlertCircle;
    return {
      id: request.id,
      source: request,
      title: projection.patientDisplay.name || 'Unknown patient',
      subtitle: `${projection.serviceDisplay.label} - ${projection.facilityDisplay.name}`,
      meta: projection.identity.displayId || projection.locationDisplay.label,
      trailing: formatRequestDayTime(projection.identity.createdAt),
      statusLabel: status.label,
      statusClass: status.className,
      icon: projection.patientDisplay.name ? Icon : UserRound,
      iconClass: getRequestAvatarClass(request),
      initials: projection.patientDisplay.initials,
      avatarUrl: projection.patientDisplay.avatar,
      avatarInitials: projection.patientDisplay.avatar ? projection.patientDisplay.initials : undefined,
    };
  }), [emergencies]);

  // Honest windowed pagination: the fetch is a Supabase range window, so the
  // footer says "Page X of Y" instead of a row-replacing grow control.
  const footer = pagination?.totalPages > 1
    ? <TabletPaginationFooter pagination={pagination} loading={loading || isFetching} />
    : null;

  return (
    <TabletCollectionPage
      detail={detail}
      records={records}
      kpis={kpis}
      activeKpi={kpiFilter}
      onKpiChange={setKpiFilter}
      canvas
      loading={loading}
      isFetching={isFetching}
      error={loadError}
      onRetry={onRetry}
      onRefresh={onRefresh}
      searchValue={filters.search || ''}
      onSearchCommit={(value) => setFilters?.((current) => ({ ...current, search: value }))}
      searchPlaceholder="Search request, patient, facility..."
      onOpenFilters={onOpenFilters}
      filtersActive={hasActiveRequestFilters(filters)}
      filterSheetOpen={filterSheetOpen}
      onOpenAnalytics={onViewAnalytics}
      focusedId={focusedRequest?.id}
      onFocus={onFocusRequest}
      onOpen={onView}
      selectable={selectionEnabled}
      selectedIds={selectedIds}
      onToggleSelect={onSelect}
      onSelectClick={onSelectClick}
      onSelectAll={onSelectAll}
      scrollResetKey={pagination?.accumulates ? pagination.scopeRevision : pagination?.currentPage}
      emptyTitle={kpiFilter === 'pending' ? 'Nothing needs attention' : 'No requests found'}
      emptyBody={null}
      countLabel={`${pagination?.totalCount ?? emergencies.length} requests`}
      footer={footer}
    />
  );
};

export default TabletEmergency;
