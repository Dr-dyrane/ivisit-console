import React from 'react';
import { WorkspaceStage } from '../../console/WorkspaceStage';
import { SignalPanel } from '../../console/SignalPanel';
import { MobileKPIStrip } from '../../mobile/MobileKPIStrip';
import { MOBILE_REQUEST_KPIS } from '../../mobile/requests/mobileEmergencyModel';
import {
  getRequestKpiCount,
  getRequestSignal,
  hasActiveRequestFilters,
  REQUEST_TONE_CLASS,
} from './requestPageModel';
import { RequestDetailRail } from './RequestDetailRail';
import { RequestsDesktopList } from './RequestsDesktopList';

export const RequestsDesktopWorkspace = ({
  requests,
  loading,
  isFetching = false,
  includeMine = false,
  dispatchPending = false,
  completePending = false,
  stats,
  filters,
  setFilters,
  kpiFilter,
  setKpiFilter,
  focusedRequest,
  setFocusedRequestId,
  currentUser,
  onView,
  onViewAnalytics,
  onDelete,
  onDispatch,
  onComplete,
  onProcessCash,
  pagination,
  openFilters,
  filterSheetOpen,
  filterTriggerState,
  loadError,
  onRetry,
  moduleRailItems,
  routingPath,
  onRailNavigate,
  selectable = false,
  selectedIds = [],
  onToggleSelect,
  onSelectClick,
  onSelectAll,
  sortConfig,
  onSort,
}) => {
  const signalScope = getRequestKpiCount({ id: "pending", stats, requests }) > 0 ? "pending" : (kpiFilter || "pending");
  const signal = getRequestSignal({ stats, requests, kpiFilter: signalScope, loadError });
  const signalTarget = kpiFilter === signalScope ? "all" : signalScope;
  const hasFilter = hasActiveRequestFilters(filters);
  const kpiPool = includeMine
    ? MOBILE_REQUEST_KPIS
    : MOBILE_REQUEST_KPIS.filter((option) => option.id !== 'mine');

  return (
    <WorkspaceStage
      moduleRailItems={moduleRailItems}
      activePath="/emergencies"
      routingPath={routingPath}
      onRailNavigate={onRailNavigate}
      rail={(
        <RequestDetailRail
          request={focusedRequest}
          currentUser={currentUser}
          loading={loading}
          hasFilter={hasFilter}
          dispatchPending={dispatchPending}
          completePending={completePending}
          onView={onView}
          onDelete={onDelete}
          onDispatch={onDispatch}
          onComplete={onComplete}
          onProcessCash={onProcessCash}
        />
      )}
    >
      <SignalPanel signal={signal} loading={loading} toneClassMap={REQUEST_TONE_CLASS} compact onSignalActivate={loadError ? onRetry : () => setKpiFilter(signalTarget)} signalActionLabel={loadError ? "Retry requests" : signalTarget === "all" ? "Show all requests" : "Show this request scope"}>
        <MobileKPIStrip
          kpis={kpiPool.map((option) => ({ ...option, value: getRequestKpiCount({ id: option.id, stats, requests }) }))}
          activeKpi={kpiFilter || 'pending'}
          onKpiClick={setKpiFilter}
          loading={loading}
          loadingCount={kpiPool.length}
          dataAttr="data-request-kpi"
          animateOnMount={false}
          wrap
        />
      </SignalPanel>

      <RequestsDesktopList
        onViewAnalytics={onViewAnalytics}
        requests={requests}
        loading={loading}
        isFetching={isFetching}
        filters={filters}
        setFilters={setFilters}
        kpiFilter={kpiFilter}
        setKpiFilter={setKpiFilter}
        focusedRequest={focusedRequest}
        setFocusedRequestId={setFocusedRequestId}
        onView={onView}
        pagination={pagination}
        openFilters={openFilters}
        filterSheetOpen={filterSheetOpen}
        filterTriggerState={filterTriggerState}
        loadError={loadError}
        onRetry={onRetry}
        selectable={selectable}
        selectedIds={selectedIds}
        onToggleSelect={onToggleSelect}
        onSelectClick={onSelectClick}
        onSelectAll={onSelectAll}
        sortConfig={sortConfig}
        onSort={onSort}
      />
    </WorkspaceStage>
  );
};
