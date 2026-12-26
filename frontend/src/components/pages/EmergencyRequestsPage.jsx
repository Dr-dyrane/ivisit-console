import React, { useMemo, useState } from 'react';
import { Plus, Filter as FilterIcon, Trash2 } from 'lucide-react';
import { usePageFooter, usePageHeader, usePageShell } from '../../contexts/LayoutContext';
import { Button } from '../ui/button';
import { BulkActionBar } from '../common/BulkActionBar';
import { FilterSheet } from '../common/FilterSheet';
import { SEOHead } from '../common/SEOHead';
import { MobileEmergency } from '../mobile/MobileEmergency';
import { EmergencyRequestModal } from '../modals/EmergencyRequestModal';
import { RequestConfirmationSheet } from '../mobile/requests/RequestConfirmationSheet';
import { RequestStatisticsSheet } from '../mobile/requests/RequestStatisticsSheet';
import { RequestsDesktopWorkspace } from './requests/RequestsDesktopWorkspace';
import { useEmergencyRequestsController } from './requests/useEmergencyRequestsController';
import { EMPTY_REQUEST_FILTERS } from './requests/requestPageModel';

// Compatibility entry point for AppRoutes.jsx and existing route imports. The Requests
// model, state controller, and desktop/mobile presentations are page-owned modules.
export const EmergencyRequestsPage = () => {
  const controller = useEmergencyRequestsController();
  const {
    isPhone,
    isTablet,
    isMobile,
    includeMine,
    currentUser,
    requests,
    loading,
    isFetching,
    isPlaceholderData,
    requestStats,
    filters,
    setFilters,
    selectedKpiFilter,
    setKpiFilter,
    followRequestStatus,
    scopeIntentRevision,
    focusedRequest,
    setFocusedRequestId,
    pagination,
    loadError,
    fetchRequests,
    filterSheetOpen,
    setFilterSheetOpen,
    filterTriggerState,
    hasFilter,
    analyticsModalOpen,
    setAnalyticsModalOpen,
    sortConfig,
    handleSort,
    visibleModuleRail,
    routingPath,
    handleRailNavigate,
    handleCreateEmergency,
    handleOpenAnalytics,
    handleViewDetails,
    handleDelete,
    handleDispatch,
    handleComplete,
    handleProcessCash,
    handleRetryPaymentUnavailable,
    cancelPending,
    selectedIds,
    handleSelectClick,
    handleToggleSelect,
    handleSelectAll,
    clearSelection,
    handleBulkCancel,
    cancellableSelectedCount,
    isDetailsModalOpen,
    activeDetailRequest,
    deepLinkKey,
    deepLinkPending,
    deepLinkTargetId,
    deepLinkUnavailable,
    closeDetailsModal,
    isEmergencyModalOpen,
    selectedRequest,
    handleCloseEmergencyModal,
    confirmationModal,
    closeConfirmationModal,
    completeModal,
    closeCompleteModal,
    executeComplete,
    filterSchema,
  } = controller;
  const compact = isPhone || isTablet;
  const [desktopRecordName,setDesktopRecordName]=useState(null);
  const RequestConfirmation = RequestConfirmationSheet;

  const canCreate = currentUser.isAdmin() || currentUser.isOrgAdmin();
  const createAction = useMemo(() => (
    canCreate ? (
      <Button
        variant="ghost"
        className={compact ? "h-9 w-9 shrink-0 rounded-button surface-control p-0 text-muted-foreground hover:bg-foreground/10 hover:text-foreground" : "h-11 shrink-0 gap-2 rounded-pill surface-control px-3 text-xs font-medium text-muted-foreground hover:bg-foreground/10 hover:text-foreground"}
        onClick={handleCreateEmergency}
        data-state={isEmergencyModalOpen ? 'open' : 'idle'}
        
        aria-label="Create new request"
        aria-haspopup="dialog"
        aria-expanded={isEmergencyModalOpen}
      >
        <Plus className="h-4 w-4" aria-hidden="true" />
        {!compact && "New request"}
      </Button>
    ) : null
  ), [canCreate, compact, handleCreateEmergency, isEmergencyModalOpen]);

  const filterButtonComponent = useMemo(() => (
    <Button
      variant="ghost"
      size="icon"
      onClick={() => setFilterSheetOpen(true)}
      data-state={filterTriggerState}
      className="squircle h-9 w-9 bg-muted/20 text-muted-foreground transition-all hover:bg-foreground/10 hover:text-foreground active:scale-95"
      aria-label="Filter requests"
      aria-haspopup="dialog"
      aria-expanded={filterSheetOpen}
    >
      <FilterIcon className="h-4 w-4" />
      {hasFilter && <span className="absolute right-2 top-2 h-2 w-2 rounded-pill bg-sky-500" />}
    </Button>
  ), [filterSheetOpen, filterTriggerState, hasFilter, setFilterSheetOpen]);

  const desktopBreadcrumb = !compact && desktopRecordName;
  usePageHeader(desktopBreadcrumb ? `Requests / ${desktopRecordName}` : 'Requests', null, null, compact ? filterButtonComponent : null, desktopBreadcrumb ? 'breadcrumb' : 'page');
  usePageFooter(null, 'status', false);
  usePageShell({ bleed: true, hideFab: true });

  return (
    <div className={isTablet ? "min-h-0 text-foreground" : "min-h-screen text-foreground"}>
      <SEOHead title="Requests" description="Review requests and route care from one place." />

      {compact ? (
        <MobileEmergency
          createAction={createAction}
          adaptiveTablet={isTablet}
          onFocusedRequestIdChange={setFocusedRequestId}
          emergencies={requests}
          loading={loading}
          isFetching={isFetching}
          isPlaceholderData={isPlaceholderData}
          statistics={requestStats}
          filters={filters}
          setFilters={setFilters}
          deepLinkKey={deepLinkKey}
          deepLinkPending={deepLinkPending}
          deepLinkTargetId={deepLinkTargetId}
          deepLinkUnavailable={deepLinkUnavailable}
          incomingRequestId={!deepLinkPending && isDetailsModalOpen ? activeDetailRequest?.id : null}
          onIncomingRequestHandled={closeDetailsModal}
          onView={handleViewDetails}
          onDispatch={handleDispatch}
          onComplete={handleComplete}
          onProcessCash={handleProcessCash}
          onCancel={handleDelete}
          onRetryPayment={handleRetryPaymentUnavailable}
          onRefresh={fetchRequests}
          onViewAnalytics={handleOpenAnalytics}
          canManageRequests={currentUser.canOperateDispatch()}
          includeMine={includeMine}
          canOpenFinance={currentUser.isAdmin() || currentUser.isOrgAdmin()}
          canCompleteRequest={currentUser.canCompleteRequest}
          onOpenFilters={() => setFilterSheetOpen(true)}
          filterSheetOpen={filterSheetOpen}
          analyticsOpen={analyticsModalOpen}
          hasMore={pagination.hasNextPage}
          onLoadMore={pagination.nextPage}
          currentPage={pagination.currentPage}
          loadError={loadError}
          onRetry={fetchRequests}
          kpiFilter={selectedKpiFilter}
          setKpiFilter={setKpiFilter}
          onFollowRequestStatus={followRequestStatus}
          scopeIntentRevision={scopeIntentRevision}
          selectionEnabled={currentUser.isAdmin()}
          selectedIds={selectedIds}
          onSelect={handleToggleSelect}
          onSelectAll={handleSelectAll}
          onBulkCancel={handleBulkCancel}
          cancellableCount={cancellableSelectedCount}
        />
      ) : (
        <RequestsDesktopWorkspace
          createAction={createAction}
          onViewAnalytics={canCreate ? handleOpenAnalytics : undefined}
          requests={isPlaceholderData ? [] : requests}
          loading={loading || isPlaceholderData}
          isFetching={isFetching}
          includeMine={includeMine}
          stats={requestStats}
          filters={filters}
          setFilters={setFilters}
          kpiFilter={selectedKpiFilter}
          setKpiFilter={setKpiFilter}
          onFollowRequestStatus={followRequestStatus}
          scopeIntentRevision={scopeIntentRevision}
          focusedRequest={isPlaceholderData ? null : focusedRequest}
          setFocusedRequestId={setFocusedRequestId}
          currentUser={currentUser}
          onRecordHeadingChange={setDesktopRecordName}
          deepLinkKey={deepLinkKey}
          deepLinkPending={deepLinkPending}
          deepLinkTargetId={deepLinkTargetId}
          deepLinkUnavailable={deepLinkUnavailable}
          incomingRequestId={!deepLinkPending && isDetailsModalOpen ? activeDetailRequest?.id : null}
          onIncomingRequestHandled={closeDetailsModal}
          onView={handleViewDetails}
          onDelete={handleDelete}
          onDispatch={handleDispatch}
          onComplete={handleComplete}
          onProcessCash={handleProcessCash}
          pagination={pagination}
          openFilters={() => setFilterSheetOpen(true)}
          filterSheetOpen={filterSheetOpen}
          filterTriggerState={filterTriggerState}
          loadError={loadError}
          onRetry={fetchRequests}
          moduleRailItems={visibleModuleRail}
          routingPath={routingPath}
          onRailNavigate={handleRailNavigate}
          selectable={currentUser.isAdmin()}
          selectedIds={selectedIds}
          onToggleSelect={handleToggleSelect}
          onSelectClick={handleSelectClick}
          onSelectAll={handleSelectAll}
          sortConfig={sortConfig}
          onSort={handleSort}
        />
      )}

      {!compact && currentUser.isAdmin() && (
        <BulkActionBar selectedCount={selectedIds.length} onClear={clearSelection}>
          <Button
            variant="ghost"
            size="icon"
            onClick={handleBulkCancel}
            disabled={cancelPending || cancellableSelectedCount === 0}
            className="h-10 w-10 rounded-pill bg-destructive/15 text-destructive transition-all hover:bg-destructive hover:text-white active:scale-[0.96] disabled:opacity-40"
            title={cancellableSelectedCount === 0 ? 'No cancellable requests selected' : `Cancel ${cancellableSelectedCount} cancellable request${cancellableSelectedCount === 1 ? '' : 's'}`}
            aria-label={cancellableSelectedCount === 0 ? 'No cancellable requests selected' : `Cancel ${cancellableSelectedCount} cancellable requests`}
          >
            <Trash2 className="h-5 w-5" />
          </Button>
        </BulkActionBar>
      )}

      <EmergencyRequestModal
        isOpen={isEmergencyModalOpen}
        onClose={handleCloseEmergencyModal}
        request={selectedRequest}
        mode="create"
      />

      <FilterSheet
        isOpen={filterSheetOpen}
        onOpenChange={setFilterSheetOpen}
        filterSchema={filterSchema}
        onApply={setFilters}
        initialValues={filters}
        resetValues={EMPTY_REQUEST_FILTERS}
        workflowPresentation={true}
        resetLabel="Clear"
        title="Filters"
        description="Filter Requests by search, status, and date range."
        viewToggle={null}
        isMobile={isMobile}
      />

      <RequestStatisticsSheet open={analyticsModalOpen} onClose={() => setAnalyticsModalOpen(false)} stats={requestStats} loading={loading || isFetching} error={Boolean(loadError)} />

      <RequestConfirmation
        isOpen={confirmationModal.isOpen}
        onClose={closeConfirmationModal}
        onConfirm={confirmationModal.onConfirm}
        title={confirmationModal.title}
        description={confirmationModal.description}
        variant={confirmationModal.variant}
        confirmLabel={confirmationModal.confirmLabel}
        isLoading={cancelPending}
      />

      <RequestConfirmation
        isOpen={completeModal.open}
        onClose={closeCompleteModal}
        onConfirm={() => { if (completeModal.onInlineConfirm) { closeCompleteModal(); return completeModal.onInlineConfirm(executeComplete); } return executeComplete(completeModal.request); }}
        title="Mark request complete"
        description="Mark this request complete and free assigned resources?"
        variant="default"
        confirmLabel="Mark complete"
      />
    </div>
  );
};
