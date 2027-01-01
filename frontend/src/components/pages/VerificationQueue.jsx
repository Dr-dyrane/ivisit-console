import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Ban, CheckCircle } from 'lucide-react';
import { useOrganizationRouteFilter } from '../../app/OrganizationRouteScopeContext';
import { useAuth } from '../../contexts/AuthContext';
import {isValidUUID} from '../../lib/utils';
import { useNavigation } from '../../contexts/NavigationContext';
import { useFocusedRecord } from '../../contexts/FocusedRecordContext';
import { usePageFooter, usePageHeader, usePageShell } from '../../contexts/LayoutContext';
import { useRowSelection } from '../../hooks/useRowSelection';
import { useListKeyboardNav, useScrollResetOnPage } from '../../hooks/useListKeyboardNav';
import { getConsoleModuleRailItems } from '../../config/consoleModuleRail';
import { useWayfindingNav } from '../console/WorkspaceStage';
import { SortableColumnHeader } from '../console/ActivitySheet';
import { Button } from '../ui/button';
import { ActionTooltip } from '../ui/ActionTooltip';
import { hospitalRetirementReviewEnabled } from '../../services/hospitals/retirementReview';
import { PendingEvidenceApprovalsEntry } from './verification/PendingEvidenceApprovalsEntry';
import { RetirementApprovalsEntry } from './hospitals/HospitalRetirementReview';
import { VerificationModal } from '../modals/VerificationModal';
import { ApprovalStatisticsSheet } from '../mobile/verification/ApprovalStatisticsSheet';
import { BulkActionBar } from '../common/BulkActionBar';
import { FilterSheet } from '../common/FilterSheet';
import { SEOHead } from '../common/SEOHead';
import { MobileVerification } from '../mobile/MobileVerification';
import { useCompactDetailHandoff } from '../tablet/useCompactDetailHandoff';
import { CanonicalDirectoryLayout } from '../tablet/CanonicalDirectoryLayout';
import { ApprovalDetailRail } from './verification/ApprovalDetailRail';
import { ApprovalsDesktopWorkspace } from './verification/ApprovalsDesktopWorkspace';
import { useVerificationQueueController } from './verification/useVerificationQueueController';
import {
  createVerificationFilterSchema,
  createVerificationPanelContext,
  getVerificationEmptyState,
  getVerificationRouteScope,
  hasVerificationFilter,
  normalizeApprovalFilterValues,
} from './verification/verificationQueueModel';

/**
 * Approvals route integration.
 *
 * The controller owns the two scoped queues and their distinct write receivers.
 * This facade keeps shell, focus, selection, keyboard, modal, and responsive
 * composition explicit so the route contract stays inspectable.
 */
export const VerificationQueue = () => {
  const { user, profile } = useAuth();
  return <ScopedVerificationQueue key={JSON.stringify([user?.id, profile?.role, profile?.organization_id])}/>;
};

const ScopedVerificationQueue = () => {
  const { isAdmin, isOrgAdmin, profile, user, orgId } = useAuth();
  const organizationId=useOrganizationRouteFilter();
  const { isMobile, isPhone, isTablet } = useNavigation();
  const [selectedProvider, setSelectedProvider] = useState(null);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [retirementOnly,setRetirementOnly]=useState(false);

  const canApprove = isAdmin();
  const canReview = canApprove || (isOrgAdmin() && Boolean(profile?.organization_id));
  const canRetire=!organizationId&&canReview&&hospitalRetirementReviewEnabled&&isValidUUID(user?.id)&&(canApprove||isValidUUID(orgId));
  const routeScope = getVerificationRouteScope(
    typeof window !== 'undefined' ? window.location.search : '',
  );

  const controller = useVerificationQueueController({
    canReview,
    canApprove,
    initialQueueType: canApprove && !organizationId ? routeScope.queueType : 'organizations',
    providerTypeFilter: routeScope.providerTypeFilter,
    organizationId,
  });
  const {
    stats,
    orgStats,
    activeStats,
    sortedItems,
    loading,
    isFetching,
    loadError,
    actionLoading,
    filters,
    setFilters,
    sortConfig,
    queueType,
    setQueueType,
    pagination,
    refetchActive,
    handleApplyFilters,
    setStatusFilter,
    setSearchFilter,
    handleSort,
    handleVerify,
    handleVerifyOrg,
    handleReviewEvidence,
    handleViewEvidence,
    handleReviewClaim,
    handleReviewOnboardingOrganization,
    handleBulkAction: executeBulkAction,
  } = controller;

  // ADOPT-20: the shared record modal is LANE-AWARE. Facility rows route modal
  // Approve/Reject to the facility receiver (handleVerifyOrg -> verifyOrganization
  // -> hospitals.verification_status, the same write the rail and bulk bar use).
  // Before this, every lane handed the modal verifyProvider, which threw
  // 'Provider not found' on every hospital id.
  const isFacilityQueue = queueType === 'organizations';
  const modalVerifyHandler = isFacilityQueue ? handleVerifyOrg : handleVerify;

  const roleKind = canApprove ? 'admin' : (isOrgAdmin() ? 'org_admin' : 'viewer');
  const visibleModuleRail = useMemo(() => getConsoleModuleRailItems(roleKind), [roleKind]);
  const { routingPath, handleRailNavigate } = useWayfindingNav();
  const { focusedRecord: focusedItem, setFocused } = useFocusedRecord('verification', sortedItems);
  const {
    selectedIds,
    handleSelectClick,
    handleToggleSelect,
    handleSelectAll,
    clearSelection,
    allSelected,
    someSelected,
  } = useRowSelection(sortedItems);
  const selectable = canApprove;

  const listScrollRef = useRef(null);
  useScrollResetOnPage(listScrollRef, pagination.scopeKey);
  const handleListKeyDown = useListKeyboardNav({
    items: sortedItems,
    focusedItem,
    setFocusedId: setFocused,
    onOpen: setSelectedProvider,
    scrollRef: listScrollRef,
    rowAttr: 'data-approval-row',
  });

  useEffect(() => {
    pagination.resetPagination();
    clearSelection();
    setFocused(null);
    // Close the open record on queue switch so the modal's lane flag and verify
    // handler can never go stale against the record it is showing.
    setSelectedProvider(null);
  }, [queueType]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    clearSelection();
  }, [pagination.scopeKey, clearSelection]);

  const handleBulkAction = useCallback((approved) => (
    executeBulkAction([...selectedIds], approved, clearSelection)
  ), [clearSelection, executeBulkAction, selectedIds]);

  const hasQueueFilter = canApprove && queueType === 'organizations';
  const hasFilter = hasVerificationFilter(filters) || hasQueueFilter;
  const emptyStateMode = hasFilter ? 'filtered' : 'unfiltered';
  const emptyState = useMemo(() => getVerificationEmptyState({
    queueType,
    canApprove,
    hasFilter: emptyStateMode === 'filtered',
  }), [queueType, canApprove, emptyStateMode]);
  const normalizeFilterDraft = useCallback(values => normalizeApprovalFilterValues(values, canApprove, canRetire), [canApprove, canRetire]);
  const filterSchema = useCallback(values => createVerificationFilterSchema(normalizeFilterDraft(values).queue, canApprove, canRetire), [canApprove, canRetire, normalizeFilterDraft]);
  const filterValues = useMemo(() => ({...filters, queue:retirementOnly?'retirement':queueType}), [filters, queueType, retirementOnly]);
  const resetFilterValues = normalizeFilterDraft({search:filters.search||'',status:'all'});
  const applyFilterValues = useCallback(values => {
    const {queue, ...nextFilters} = normalizeFilterDraft(values);
    setRetirementOnly(queue==='retirement');
    clearSelection();setFocused(null);setSelectedProvider(null);
    if(queue!=='retirement')setQueueType(queue);
    handleApplyFilters(nextFilters);
  }, [normalizeFilterDraft, setQueueType, handleApplyFilters, clearSelection, setFocused]);

  usePageHeader('Approvals');
  usePageFooter(null, 'status', false);
  usePageShell({ bleed: true, hideFab: true });

  const verificationPanelContext = useMemo(() => createVerificationPanelContext({
    queueType,
    providers: !retirementOnly&&queueType==='providers' ? sortedItems : [],
    organizations: !retirementOnly&&queueType==='organizations' ? sortedItems : [],
    activeStats: retirementOnly?{}:activeStats,
    focusedItem: retirementOnly?null:sortedItems.find(item=>item.id===focusedItem?.id) || null,
    canApprove,
    loading,
  }), [queueType, sortedItems, activeStats, focusedItem, canApprove, loading, retirementOnly]);

  const publishVerificationRouteContext = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('verificationRouteContextUpdated', {
      detail: verificationPanelContext,
    }));
  }, [verificationPanelContext]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    publishVerificationRouteContext();
    window.addEventListener('requestVerificationRouteContext', publishVerificationRouteContext);
    return () => window.removeEventListener('requestVerificationRouteContext', publishVerificationRouteContext);
  }, [publishVerificationRouteContext]);

  useEffect(() => {
    const openFilters = () => setFilterSheetOpen(true);
    const openAnalytics = () => setAnalyticsModalOpen(true);
    window.addEventListener('openFilters', openFilters);
    window.addEventListener('openAnalyticsModal', openAnalytics);
    return () => {
      window.removeEventListener('openFilters', openFilters);
      window.removeEventListener('openAnalyticsModal', openAnalytics);
    };
  }, []);

  useEffect(() => {
    const openVisibleApprovalRecord = event => {
      if (retirementOnly || !canReview || event.detail?.queueType !== queueType) return;
      const record = sortedItems.find(item => item.id === event.detail?.id);
      if (!record) return;
      setFocused(record.id);
      setSelectedProvider(record);
    };
    window.addEventListener('openVisibleApprovalRecord',openVisibleApprovalRecord);
    return () => window.removeEventListener('openVisibleApprovalRecord',openVisibleApprovalRecord);
  }, [canReview,queueType,sortedItems,setFocused,retirementOnly]);

  const timeHeader = (
    <SortableColumnHeader
      label="Applied"
      sortKey="created_at"
      sortConfig={sortConfig}
      onSort={handleSort}
    />
  );

  const setMobileFilters = useCallback((updater) => {
    setFilters((current) => (typeof updater === 'function' ? updater(current) : updater));
    pagination.resetPagination();
  }, [pagination.resetPagination, setFilters]);

  const handoff = useCompactDetailHandoff({
    records:sortedItems, compact:isPhone || isTablet, phone:isPhone,
    blocked:Boolean(!canReview || retirementOnly || selectedProvider), rowAttribute:'data-mobile-approval-row',
    scope:queueType,
  });
  const directory = (selectRecord, activeRecordId) => (
    <MobileVerification
          retirementEntry={<>{canRetire&&<RetirementApprovalsEntry search={filters.search} createdAt={filters.created_at} status={filters.status}/>}{canApprove&&!organizationId&&<PendingEvidenceApprovalsEntry actorId={user?.id}/>}</>}
          queueType={queueType}
          hasQueueFilter={hasQueueFilter}
          providers={queueType === 'providers' ? sortedItems : []}
          organizations={queueType === 'organizations' ? sortedItems : []}
          loading={loading}
          loadError={loadError}
          canReview={canReview}
          pagination={pagination}
          onSelectRecord={selectRecord}
          onOpenRecord={setSelectedProvider}
          activeRecordId={activeRecordId}
          stats={stats}
          orgStats={orgStats}
          filters={filters}
          setFilters={setMobileFilters}
          onViewProvider={setSelectedProvider}
          onVerifyProvider={canApprove ? handleVerify : null}
          onVerifyOrganization={canApprove ? handleVerifyOrg : null}
          canApprove={canApprove}
          onRefresh={refetchActive}
          onOpenFilters={() => setFilterSheetOpen(true)}
          onViewAnalytics={() => setAnalyticsModalOpen(true)}
          isFetching={isFetching}
          filterSheetOpen={filterSheetOpen}
          analyticsOpen={analyticsModalOpen}
          selectedIds={selectedIds}
          onSelect={canApprove ? handleToggleSelect : null}
          onSelectAll={canApprove ? handleSelectAll : null}
        />
  );

  if(retirementOnly&&canRetire)return <div className="min-h-screen text-foreground">
    <SEOHead title="Approvals" description="Review pending hospital retirement requests."/>
    <RetirementApprovalsEntry categoryOnly isDesktop={!isPhone&&!isTablet} moduleRailItems={visibleModuleRail} routingPath={routingPath} onRailNavigate={handleRailNavigate} filterSheetOpen={filterSheetOpen} search={filters.search} createdAt={filters.created_at} onSearch={setSearchFilter} onOpenFilters={()=>setFilterSheetOpen(true)}/>
    <FilterSheet isOpen={filterSheetOpen} onOpenChange={setFilterSheetOpen} initialValues={filterValues} normalizeValues={normalizeFilterDraft} resetValues={resetFilterValues} resetLabel="Clear" workflowPresentation onApply={applyFilterValues} filterSchema={filterSchema} isMobile={isMobile}/>
  </div>;

  if (isPhone) {
    return (
      <div className="min-h-screen">
        <SEOHead title="Approvals" description="Review provider and facility approvals in iVisit Console." />

        {directory()}

        <FilterSheet
          isOpen={filterSheetOpen}
          onOpenChange={setFilterSheetOpen}
          initialValues={filterValues}
          normalizeValues={normalizeFilterDraft}
          resetValues={resetFilterValues}
          resetLabel="Clear"
          workflowPresentation
          onApply={applyFilterValues}
          filterSchema={filterSchema}
          viewToggle={null}
          isMobile
        />

        <ApprovalStatisticsSheet
          open={analyticsModalOpen}
          onClose={() => setAnalyticsModalOpen(false)}
          queueType={queueType} stats={activeStats} loading={loading||isFetching} error={loadError}
        />

        <VerificationModal
          isOpen={Boolean(selectedProvider || handoff.record)}
          provider={selectedProvider || handoff.record}
          isFacility={isFacilityQueue}
          mode="view"
          onClose={selectedProvider ? () => setSelectedProvider(null) : handoff.dismiss}
          onVerify={canApprove ? modalVerifyHandler : null}
          onReviewEvidence={canApprove ? handleReviewEvidence : null}
          onViewEvidence={canApprove ? handleViewEvidence : null}
          onReviewClaim={canApprove ? handleReviewClaim : null}
          onReviewOrganization={canApprove ? handleReviewOnboardingOrganization : null}
        />
      </div>
    );
  }

  if (isTablet) {
    return (
      <div className="min-h-screen text-foreground">
        <SEOHead title="Approvals" description="Review provider and facility approvals in iVisit Console." />

        <CanonicalDirectoryLayout pairedDirectory name="Approvals" records={sortedItems} initialRecordId={handoff.id} onRecordChange={handoff.select} focused={focusedItem} onFocus={setFocused}
          renderDirectory={directory} renderDetail={(item, layout) => (
            <ApprovalDetailRail
              item={item}
              queueType={queueType}
              canApprove={canApprove}
              actionLoading={actionLoading}
              loading={loading}
              hasFilter={hasFilter}
              onOpen={setSelectedProvider}
              onApprove={(item) => (queueType === 'providers'
                ? handleVerify(item.id, true)
                : handleVerifyOrg(item.id, true))}
              onReject={queueType === 'organizations'
                ? (item) => handleVerifyOrg(item.id, false)
                : undefined}
              {...layout}
            />
          )}
        />

        {selectable && (
          <BulkActionBar selectedCount={selectedIds.length} onClear={clearSelection}>
            {queueType === 'organizations' && (
              <ActionTooltip label="Reject Selected"><Button
                variant="ghost"
                size="icon"
                onClick={() => handleBulkAction(false)}
                disabled={actionLoading || selectedIds.length === 0}
                className="h-10 w-10 rounded-pill bg-destructive/15 text-destructive transition-all hover:bg-destructive hover:text-white active:scale-[0.96] disabled:opacity-40"
                aria-label={`Reject ${selectedIds.length} selected`}
              >
                <Ban className="h-5 w-5" />
              </Button></ActionTooltip>
            )}
            <ActionTooltip label="Approve Selected"><Button
              variant="ghost"
              size="icon"
              onClick={() => handleBulkAction(true)}
              disabled={actionLoading || selectedIds.length === 0}
              className="h-10 w-10 rounded-pill bg-emerald-500/15 text-emerald-600 transition-all hover:bg-emerald-500 hover:text-white active:scale-[0.96] disabled:opacity-40 dark:text-emerald-300"
              aria-label={`Approve ${selectedIds.length} selected`}
            >
              <CheckCircle className="h-5 w-5" />
            </Button></ActionTooltip>
          </BulkActionBar>
        )}

        <VerificationModal
          isOpen={Boolean(selectedProvider)}
          provider={selectedProvider}
          isFacility={isFacilityQueue}
          mode="view"
          onClose={() => setSelectedProvider(null)}
          onVerify={canApprove ? modalVerifyHandler : null}
          onReviewEvidence={canApprove ? handleReviewEvidence : null}
          onViewEvidence={canApprove ? handleViewEvidence : null}
          onReviewClaim={canApprove ? handleReviewClaim : null}
          onReviewOrganization={canApprove ? handleReviewOnboardingOrganization : null}
        />

        <FilterSheet
          isOpen={filterSheetOpen}
          onOpenChange={setFilterSheetOpen}
          initialValues={filterValues}
          normalizeValues={normalizeFilterDraft}
          resetValues={resetFilterValues}
          resetLabel="Clear"
          workflowPresentation
          onApply={applyFilterValues}
          filterSchema={filterSchema}
          isMobile={isMobile}
        />

        <ApprovalStatisticsSheet
          open={analyticsModalOpen}
          onClose={() => setAnalyticsModalOpen(false)}
          queueType={queueType} stats={activeStats} loading={loading||isFetching} error={loadError}
        />
      </div>
    );
  }

  return (
    <div className="min-h-screen text-foreground">
      <SEOHead title="Approvals" description="Review provider and facility approvals in iVisit Console." />

      <ApprovalsDesktopWorkspace
        retirementEntry={<>{canRetire&&<RetirementApprovalsEntry search={filters.search} createdAt={filters.created_at} status={filters.status}/>}{canApprove&&!organizationId&&<PendingEvidenceApprovalsEntry actorId={user?.id}/>}</>}
        queueType={queueType}
        items={sortedItems}
        activeStats={activeStats}
        loading={loading}
        isFetching={isFetching}
        loadError={loadError}
        canReview={canReview}
        canApprove={canApprove}
        actionLoading={actionLoading}
        focusedItem={focusedItem}
        setFocusedId={setFocused}
        filters={filters}
        setStatusFilter={setStatusFilter}
        setSearchFilter={setSearchFilter}
        hasFilter={hasFilter}
        emptyState={emptyState}
        filterSheetOpen={filterSheetOpen}
        openFilters={() => setFilterSheetOpen(true)}
        onViewAnalytics={() => setAnalyticsModalOpen(true)}
        analyticsOpen={analyticsModalOpen}
        onRetry={refetchActive}
        pagination={pagination}
        selectable={selectable}
        selectedIds={selectedIds}
        allSelected={allSelected}
        someSelected={someSelected}
        onToggleSelect={handleToggleSelect}
        onSelectClick={handleSelectClick}
        onSelectAll={handleSelectAll}
        onOpenRecord={setSelectedProvider}
        onApprove={(item) => (queueType === 'providers'
          ? handleVerify(item.id, true)
          : handleVerifyOrg(item.id, true))}
        onReject={queueType === 'organizations'
          ? (item) => handleVerifyOrg(item.id, false)
          : undefined}
        moduleRailItems={visibleModuleRail}
        routingPath={routingPath}
        onRailNavigate={handleRailNavigate}
        listScrollRef={listScrollRef}
        onListKeyDown={handleListKeyDown}
        timeHeader={timeHeader}
      />

      {selectable && (
        <BulkActionBar selectedCount={selectedIds.length} onClear={clearSelection}>
          {queueType === 'organizations' && (
            <ActionTooltip label="Reject Selected"><Button
              variant="ghost"
              size="icon"
              onClick={() => handleBulkAction(false)}
              disabled={actionLoading || selectedIds.length === 0}
              className="h-10 w-10 rounded-pill bg-destructive/15 text-destructive transition-all hover:bg-destructive hover:text-white active:scale-[0.96] disabled:opacity-40"
              aria-label={`Reject ${selectedIds.length} selected`}
            >
              <Ban className="h-5 w-5" />
            </Button></ActionTooltip>
          )}
          <ActionTooltip label="Approve Selected"><Button
            variant="ghost"
            size="icon"
            onClick={() => handleBulkAction(true)}
            disabled={actionLoading || selectedIds.length === 0}
            className="h-10 w-10 rounded-pill bg-emerald-500/15 text-emerald-600 transition-all hover:bg-emerald-500 hover:text-white active:scale-[0.96] disabled:opacity-40 dark:text-emerald-300"
            aria-label={`Approve ${selectedIds.length} selected`}
          >
            <CheckCircle className="h-5 w-5" />
          </Button></ActionTooltip>
        </BulkActionBar>
      )}

      <VerificationModal
        isOpen={Boolean(selectedProvider)}
        provider={selectedProvider}
        isFacility={isFacilityQueue}
        mode="view"
        onClose={() => setSelectedProvider(null)}
        onVerify={canApprove ? modalVerifyHandler : null}
        onReviewEvidence={canApprove ? handleReviewEvidence : null}
        onViewEvidence={canApprove ? handleViewEvidence : null}
        onReviewClaim={canApprove ? handleReviewClaim : null}
        onReviewOrganization={canApprove ? handleReviewOnboardingOrganization : null}
      />

      <FilterSheet workflowPresentation
        isOpen={filterSheetOpen}
        onOpenChange={setFilterSheetOpen}
        initialValues={filterValues}
        normalizeValues={normalizeFilterDraft}
        resetValues={resetFilterValues}
        resetLabel="Clear"
        onApply={applyFilterValues}
        filterSchema={filterSchema}
        isMobile={isMobile}
      />

      <ApprovalStatisticsSheet
        open={analyticsModalOpen}
        onClose={() => setAnalyticsModalOpen(false)}
        queueType={queueType} stats={activeStats} loading={loading||isFetching} error={loadError}
      />
    </div>
  );
};
