import React, { useMemo } from 'react';
import {
  getOrganizationStateCount,
  getOrganizationVerificationMeta,
  getOrganizationIdentity,
  hasActiveOrganizationFilters,
  formatOrganizationWalletForRow,
  getOrganizationProvenanceMeta,
} from '../pages/organizations/organizationPageModel';
import {
  getOrganizationIdentityClass,
  ORGANIZATION_KPI_IMPORTANCE,
  ORGANIZATION_KPI_OPTIONS,
  PINNED_ORGANIZATION_KPI_IDS,
} from '../pages/organizations/organizationPresentation';
import { SignalPanel } from '../console/SignalPanel';
import { getOrganizationSignal, organizationToneClass } from '../pages/organizations/organizationPresentation';
import { TabletCollectionPage } from './TabletCollectionPage';
import { TabletPaginationFooter } from './TabletCollectionControls';

export const TabletOrganizations = ({
  organizations = [], loading, isFetching, stats, filters = {}, setFilters,
  kpiFilter = 'all', setKpiFilter, focusedOrganization, onFocus, onView,
  onRefresh, onRetry, loadError, onOpenFilters, filterSheetOpen = false, onViewAnalytics,
  selectable, selectedIds, onToggleSelect, onSelectClick, onSelectAll, allSelected, someSelected,
  pagination, detail,
}) => {
  const kpis = useMemo(() => ORGANIZATION_KPI_OPTIONS.map((option) => ({
    ...option,
    value: getOrganizationStateCount({ id: option.id, stats, organizations }),
  })), [organizations, stats]);
  const records = useMemo(() => organizations.map((organization) => {
    const status = getOrganizationVerificationMeta(organization);
    const identity = getOrganizationIdentity(organization);
    const provenance = getOrganizationProvenanceMeta(organization);
    return {
      id: organization.id,
      source: organization,
      title: organization.name || 'Unnamed organization',
      trailing: formatOrganizationWalletForRow(organization) === 'Not available' ? '—' : formatOrganizationWalletForRow(organization),
      trailingPrimary: !provenance.demo && organization.wallet_balance != null && Boolean(organization.wallet_currency),
      statusMarker: provenance.demo ? undefined : status.icon,
      statusLabel: provenance.demo ? provenance.shortLabel : status.label,
      statusClass: provenance.demo ? provenance.tone : status.tone,
      icon: identity.icon,
      iconClass: getOrganizationIdentityClass(identity),
    };
  }), [organizations]);

  return (
    <TabletCollectionPage
      canvas compactIdentity kpiWrap={false}
      headingSlot={<SignalPanel compact prominent signal={getOrganizationSignal({stats,kpiFilter,loadError,hasAny:organizations.length>0})} loading={loading} toneClassMap={organizationToneClass}/>}
      entityLabel="organizations" statsLabel="Organization statistics"
      detail={detail} records={records} kpis={kpis} activeKpi={kpiFilter}
      onKpiChange={setKpiFilter}
      kpiPinnedIds={PINNED_ORGANIZATION_KPI_IDS} kpiImportance={ORGANIZATION_KPI_IMPORTANCE}
      loading={loading} isFetching={isFetching}
      error={loadError} onRetry={onRetry} onRefresh={onRefresh}
      searchValue={filters.search || ''}
      onSearchCommit={(value) => setFilters?.({ ...filters, search: value })}
      searchPlaceholder="Search organization, email, Stripe ID..." onOpenFilters={onOpenFilters}
      filtersActive={hasActiveOrganizationFilters(filters, kpiFilter)} filterSheetOpen={filterSheetOpen}
      onOpenAnalytics={onViewAnalytics}
      focusedId={focusedOrganization?.id} onFocus={onFocus} onOpen={onView}
      selectable={selectable} selectedIds={selectedIds} onToggleSelect={onToggleSelect}
      onSelectClick={onSelectClick}
      onSelectAll={onSelectAll} allSelected={allSelected} someSelected={someSelected}
      emptyTitle="No organizations found" emptyBody="Organizations in this scope will appear here."
      countLabel={getOrganizationStateCount({id:kpiFilter,stats}) == null ? 'Count unavailable' : `${getOrganizationStateCount({id:kpiFilter,stats})} organizations`}
      scrollResetKey={pagination?.currentPage}
      footer={pagination?.totalPages > 1
        ? <TabletPaginationFooter pagination={pagination} loading={loading || isFetching} />
        : null}
    />
  );
};

export default TabletOrganizations;
