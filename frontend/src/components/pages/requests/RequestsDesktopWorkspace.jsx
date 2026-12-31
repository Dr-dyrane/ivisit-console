import React, { useEffect, useRef, useState } from 'react';
import { WorkspaceStage } from '../../console/WorkspaceStage';
import { DirectoryDisclosure } from '../../console/DirectoryDisclosure';
import { MobileKPIStrip } from '../../mobile/MobileKPIStrip';
import { buildEmergencyRenderProjection } from '../../../utils/emergencyRequestMapper';
import { useMobileEmergencyController } from '../../mobile/requests/useMobileEmergencyController';
import { MOBILE_REQUEST_KPIS } from '../../mobile/requests/mobileEmergencyModel';
import {
  getRequestKpiCount,
  getRequestDirectorySignal,
  hasActiveRequestFilters,
} from './requestPageModel';
import { RequestDetailRail } from './RequestDetailRail';
import { RequestsDesktopList } from './RequestsDesktopList';
import { sortRequestsByActivity } from '../../../utils/requestDisplay';
import {useMapRecordReturn} from '../../../app/mapRecordReturn';

export const RequestsDesktopWorkspace = ({
  requests,
  loading,
  isFetching = false,
  includeMine = false,
  stats,
  filters,
  setFilters,
  kpiFilter,
  setKpiFilter,
  onFollowRequestStatus,
  scopeIntentRevision = 0,
  focusedRequest,
  setFocusedRequestId,
  currentUser,
  onView,
  onViewAnalytics,
  createAction,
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
  incomingRequestId,
  onIncomingRequestHandled,
  onRecordHeadingChange,
  deepLinkKey,
  deepLinkPending = false,
  deepLinkTargetId,
  deepLinkUnavailable = false,
}) => {
  const explicitId = useRef(null);
  // Desktop uses the same scoped record + command readback controller as mobile.
  // The table remains paginated; it must not accumulate old pages or filters.
  const controller = useMobileEmergencyController({
    emergencies: requests, loading, statistics: stats, filters, setFilters,
    filterSheetOpen, hasMore: false, currentPage: 1, kpiFilter,
    selectionEnabled: selectable, selectedIds, includeMine, scopeIntentRevision, listPageScope: pagination.currentPage,
    onFollowRequestStatus: (follow, record) => {
      explicitId.current = record.id;
      setFocusedRequestId(record.id);
      onFollowRequestStatus?.(follow);
    },
  });
  const {setActiveRequestId, activeRequestId, inlineDispatch} = controller;
  const focusedId = focusedRequest?.id;
  const commandBlocked = ['pending','uncertain'].includes(inlineDispatch?.phase);
  const [handledRoute,setHandledRoute] = useState(null);
  // Don't render a previous/default record while an explicitly scoped link is
  // resolving, including the frame before the selected target reaches this pane.
  const awaitingRoute = Boolean(deepLinkKey && handledRoute !== deepLinkKey);
  const resolvingRoute = deepLinkPending || (awaitingRoute && !deepLinkUnavailable);
  const suppressRecord = deepLinkPending || awaitingRoute;
  const lastScope = useRef(null);
  const scope = JSON.stringify([filters,kpiFilter,pagination.currentPage]);
  const scopeIntent = JSON.stringify([scopeIntentRevision,pagination.currentPage]);
  const lastScopeIntent = useRef(scopeIntent);
  const [detailEntry,setDetailEntry] = useState({id:null, revision:0, focused:false});
  const [collapsed,setCollapsed] = useState(false);
  const openRecord=(id,focused=false) => {
    setCollapsed(false);
    setActiveRequestId(id);
    setDetailEntry(previous=>({id,revision:previous.revision+1,focused}));
  };

  useEffect(() => {
    if (loading || incomingRequestId || suppressRecord || commandBlocked || inlineDispatch || collapsed) return;
    const scopeChanged = lastScope.current !== scope;
    lastScope.current = scope;
    const intentChanged = lastScopeIntent.current !== scopeIntent;
    lastScopeIntent.current = scopeIntent;
    // Initial role/KPI resolution may update the effective scope after the exact
    // deep-link record arrives. Only deliberate scope changes unset that record.
    if (intentChanged) explicitId.current = null;
    if (explicitId.current || (!scopeChanged && !intentChanged && activeRequestId)) return;
    setActiveRequestId(focusedId || null);
  }, [scope, scopeIntent, focusedId, loading, incomingRequestId, suppressRecord, commandBlocked, inlineDispatch, collapsed, activeRequestId, setActiveRequestId]);

  useEffect(() => {
    if (incomingRequestId && !commandBlocked && !deepLinkPending && (!deepLinkTargetId || incomingRequestId===deepLinkTargetId)) {
      explicitId.current = incomingRequestId;
      setHandledRoute(deepLinkKey);
      lastScope.current = scope;
      lastScopeIntent.current = scopeIntent;
      setCollapsed(false);
      setActiveRequestId(incomingRequestId);
      setDetailEntry(previous=>({id:incomingRequestId,revision:previous.revision+1,focused:false}));
      onIncomingRequestHandled?.(false);
    }
  }, [incomingRequestId, commandBlocked, scope, scopeIntent, deepLinkKey, deepLinkPending, deepLinkTargetId, onIncomingRequestHandled, setActiveRequestId]);

  const activateRequest = id => {
    if (commandBlocked || resolvingRoute) return;
    setHandledRoute(deepLinkKey);
    setFocusedRequestId(id);
    explicitId.current = id;
    if (id !== activeRequestId) openRecord(id);
    else if (collapsed) setCollapsed(false);
  };
  const openSelectedRequest = request => {
    if (commandBlocked || resolvingRoute) return;
    setHandledRoute(deepLinkKey);
    setFocusedRequestId(request.id);
    explicitId.current = request.id;
    openRecord(request.id,true);
  };
  const returnToMap=useMapRecordReturn();
  const closeRecord = () => {
    if (commandBlocked) return;
    if(returnToMap?.())return;
    setCollapsed(true);
    requestAnimationFrame(()=>{
      const rows = [...document.querySelectorAll('[data-request-row]')];
      (rows.find(node=>node.dataset.requestRow === activeRequestId) || document.querySelector('[aria-label="Requests list"]'))?.focus({preventScroll:true});
    });
  };
  const selectedRecord = suppressRecord ? null : controller.activeRequest || (activeRequestId === focusedId ? focusedRequest : null);

  const breadcrumb = !collapsed && !suppressRecord && controller.activeRequest
    ? buildEmergencyRenderProjection(controller.activeRequest).patientDisplay.name : null;
  useEffect(()=>{onRecordHeadingChange?.(breadcrumb);return ()=>onRecordHeadingChange?.(null);},[breadcrumb,onRecordHeadingChange]);

  const signal = getRequestDirectorySignal({ stats, kpiFilter, loadError, loading, filters });
  const signalTarget = signal.target;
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
        <div style={{display:collapsed?'none':'contents'}} aria-hidden={collapsed?true:undefined}>
        <RequestDetailRail
          controller={suppressRecord ? {...controller,activeRequest:null} : controller}
          onClose={closeRecord}
          entryKey={`${activeRequestId}:${detailEntry.revision}`}
          initialFocusedDetails={detailEntry.id===activeRequestId && detailEntry.focused}
          currentUser={currentUser}
          loading={loading || resolvingRoute}
          hasFilter={hasFilter}
          onView={onView}
          onDelete={onDelete}
          onDispatch={onDispatch}
          onComplete={onComplete}
          onProcessCash={onProcessCash}
          onRefresh={onRetry}
        />
        </div>
      )}
    >
      <RequestsDesktopList
        renderDirectoryControls={(toolbar) => (
          <div className="px-3 shrink-0">
            <DirectoryDisclosure headline={signal.headline} lead={signal}
              addControl={createAction}
              hasFilter={hasFilter}
              onSignalActivate={loading?undefined:loadError ? onRetry : signalTarget ? () => setKpiFilter(signalTarget) : undefined}
              actionLabel={loadError ? "Retry requests" : signalTarget === "all" ? "Show all requests" : "Show this request scope"} findTitle="Find requests">
        <MobileKPIStrip
          kpis={kpiPool.map((option) => ({ ...option, value: getRequestKpiCount({ id: option.id, stats, requests }) }))}
          activeKpi={kpiFilter || 'pending'}
          onKpiClick={setKpiFilter}
          loading={loading}
          loadingCount={kpiPool.length}
          dataAttr="data-request-kpi"
          animateOnMount={false}
          wrap={false}
        />
              {toolbar}
            </DirectoryDisclosure>
          </div>
        )}

        onViewAnalytics={onViewAnalytics}
        requests={loading ? requests : sortConfig?.key === "updated_at" ? sortRequestsByActivity(controller.requestItems, sortConfig.direction) : controller.requestItems}
        followedOutsidePageId={controller.followedOutsidePageId}
        loading={loading}
        isFetching={isFetching}
        filters={filters}
        setFilters={setFilters}
        kpiFilter={kpiFilter}
        setKpiFilter={setKpiFilter}
        focusedRequest={selectedRecord}
        setFocusedRequestId={activateRequest}
        onView={openSelectedRequest}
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
