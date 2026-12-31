import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  getScheduledVisitById,
  getVisit,
  VISIT_MUTATION_UNAVAILABLE_REASON,
} from '../../services/visitsService';
import { usePageHeader, usePageFooter, usePageShell } from '../../contexts/LayoutContext';
import { usePagination } from '../../hooks/usePagination';
import { useNavigation } from '../../contexts/NavigationContext';
import { Button } from '../ui/button';
import { useWayfindingNav } from '../console/WorkspaceStage';
import { useRowSelection } from '../../hooks/useRowSelection';
import { BulkActionBar } from '../common/BulkActionBar';
import { getConsoleModuleRailItems } from '../../config/consoleModuleRail';
import { visitSourceMode } from '../../services/visits/combinedPage';
import { scheduledCareRelease } from '../../config/scheduledCareRelease';
import {
  AlertCircle,
  Calendar, Clock,
  Filter,
  LoaderCircle,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import { toast } from "sonner";
import { useAuth } from '../../contexts/AuthContext';
import { VisitRecordSheet } from './visits/VisitRecordSheet';
import { VisitStatisticsSheet } from './visits/VisitStatisticsSheet';
import { EmergencyDetailsModal } from '../modals/EmergencyDetailsModal';
import { FilterSheet } from '../common/FilterSheet';
import { SEOHead } from '../common/SEOHead';

import { MobileVisits } from '../mobile/MobileVisits';
import { TabletVisits } from '../tablet/TabletVisits';
import { VisitsDesktopWorkspace, VisitsDetailRail } from './visits/VisitsDesktopWorkspace';
import { hasActiveVisitFilters,getVisitStateIdentity } from './visits/visitPageModel';
import { useVisitsDataSource } from './visits/useVisitsDataSource';
import { useVisitsRouteBridge } from './visits/useVisitsRouteBridge';

import { canOpenScheduledVisitActions } from './visits/useScheduledVisitActions';

const isVisitAccessDeniedError = (error) => {
  const code = String(error?.code || '').toLowerCase();
  const status = Number(error?.status || error?.statusCode);
  const message = String(error?.message || '').toLowerCase();
  return ['42501', 'pgrst301'].includes(code)
    || status === 401
    || status === 403
    || message.includes('permission denied')
    || message.includes('unavailable for this role')
    || message.includes('no clinician identity');
};

const VisitDeepLinkNotice = ({ state, onRetry }) => {
  if (!state || ['idle', 'resolved'].includes(state.status)) return null;

  const loading = state.status === 'loading';
  const denied = state.status === 'denied';
  const Icon = loading ? LoaderCircle : denied ? ShieldAlert : AlertCircle;
  const message = loading
    ? 'Loading linked visit...'
    : denied
      ? 'Scheduled visit access was denied for the current role or care scope.'
      : state.status === 'not_found'
        ? 'This visit was not found in the current care scope.'
        : 'This visit could not load.';

  return (
    <div
      className="mx-4 mt-3 flex min-h-11 items-center gap-3 rounded-button bg-muted/55 px-3 py-2 text-sm text-foreground shadow-e1"
      data-testid="visit-deep-link-status"
      role={loading ? 'status' : 'alert'}
      aria-live="polite"
    >
      <Icon className={`h-4 w-4 shrink-0 ${loading ? 'animate-spin text-muted-foreground' : denied ? 'text-destructive' : 'text-amber-600'}`} />
      <span className="min-w-0 flex-1">{message}</span>
      {!loading && (
        <Button type="button" variant="ghost" size="sm" onClick={onRetry} className="h-8 shrink-0 px-3">
          Retry
        </Button>
      )}
    </div>
  );
};

export const VisitsPage = () => {
  const { isAdmin, isOrgAdmin, isProvider, isDriver, profile } = useAuth();
  const { isPhone, isTablet, isMobile } = useNavigation();
  const location = useLocation();
  const navigate = useNavigate();
  const [selectedVisit, setSelectedVisit] = useState(null);
  const [modalMode, setModalMode] = useState(null);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [filters, setFilters] = useState({});
  const canReadAppointments = scheduledCareRelease.scheduledVisitReads && (isAdmin || isOrgAdmin || (isProvider && !isDriver));
  const viewMode = visitSourceMode(filters, canReadAppointments);
  const [kpiFilter, setKpiFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'updated_at', direction: 'desc' });

  const [deepLinkState, setDeepLinkState] = useState({ status: 'idle', visitId: null });
  const deepLinkRequestRef = useRef(0);
  const { routingPath, handleRailNavigate } = useWayfindingNav();
  const [emergencyModal, setEmergencyModal] = useState({
    isOpen: false,
    request: null,
  });
  const pagination = usePagination(20,{accumulates:true});
  const { resetPagination } = pagination;
  const canEditVisits = false;
  const canCreateVisits = false;
  const {
    fetchVisits,
    focusedVisit,
    isFetching,
    loading,
    selectedKpiFilter,
    setFocusedVisitId,
    visitPageError,
    visitPageStats,
    visits,
  } = useVisitsDataSource({ filters, kpiFilter, pagination, sortConfig, viewMode, compact: true });
  const scheduledActionsEnabled = scheduledCareRelease.scheduledVisitReads
    && scheduledCareRelease.scheduledVisitActions;

  const loadDeepLinkedVisit = useCallback(async (visitId, { scheduledOnly = false } = {}) => {
    const requestId = deepLinkRequestRef.current + 1;
    deepLinkRequestRef.current = requestId;
    setDeepLinkState({ status: 'loading', visitId, scheduledOnly });

    if (scheduledOnly && !scheduledCareRelease.scheduledVisitReads) {
      setDeepLinkState({ status: 'error', visitId, scheduledOnly });
      return;
    }

    let scheduledVisit = null;
    if (scheduledCareRelease.scheduledVisitReads) {
      try {
        scheduledVisit = await getScheduledVisitById(visitId);
      } catch (error) {
        if (deepLinkRequestRef.current !== requestId) return;
        setDeepLinkState({
          status: isVisitAccessDeniedError(error) ? 'denied' : 'error',
          visitId,
          scheduledOnly,
        });
        return;
      }
    }

    try {
      if (deepLinkRequestRef.current !== requestId) return;
      if (!scheduledVisit && scheduledOnly) {
        setDeepLinkState({ status: 'not_found', visitId, scheduledOnly });
        return;
      }

      // An unmarked genuine miss may continue to the source-excluding generic
      // projection. Any scheduled read failure returned above cannot reach it.
      let visitData = scheduledVisit;
      if (!visitData) visitData = await getVisit(visitId);
      if (deepLinkRequestRef.current !== requestId) return;
      if (!visitData) {
        setDeepLinkState({ status: 'not_found', visitId, scheduledOnly });
        return;
      }
      const lane=visitData.sourceKind==='scheduled_visit'?'scheduled':'all';
      setFilters(canReadAppointments?{record_source:[lane==='scheduled'?'scheduled':'history']}:{});
      setKpiFilter('all');
      setSortConfig(lane==='scheduled'?{ key: 'scheduled_start_at', direction: 'asc' }:{key:'updated_at',direction:'desc'});
      setSelectedVisit(visitData);
      setFocusedVisitId(visitData.id || null);
      setModalMode('view');
      setDeepLinkState({ status: 'resolved', visitId, scheduledOnly });
    } catch (error) {
      if (deepLinkRequestRef.current !== requestId) return;
      setDeepLinkState({
        status: isVisitAccessDeniedError(error) ? 'denied' : 'error',
        visitId,
        scheduledOnly,
      });
    }
  }, [setFocusedVisitId]);

  useEffect(() => {
    const urlParams = new URLSearchParams(location.search);
    // Preserve the historical ?view= contract and accept Quick Search's stable ?id= link.
    const viewVisitId = urlParams.get('view') || urlParams.get('id');
    if (!viewVisitId) {
      setDeepLinkState({ status: 'idle', visitId: null });
      return undefined;
    }

    loadDeepLinkedVisit(viewVisitId, { scheduledOnly: urlParams.get('source') === 'scheduled' });
    return () => {
      deepLinkRequestRef.current += 1;
    };
  }, [loadDeepLinkedVisit, location.search]);

  const retryDeepLinkedVisit = useCallback(() => {
    if (deepLinkState.visitId) {
      loadDeepLinkedVisit(deepLinkState.visitId, { scheduledOnly: deepLinkState.scheduledOnly });
    }
  }, [deepLinkState.scheduledOnly, deepLinkState.visitId, loadDeepLinkedVisit]);

  // Row selection (donor: Requests): admin-only checkboxes + select-all with
  // shift-range. Bulk OUTCOMES stay fail-closed (terminal writes locked until
  // receiver/RLS/app-consequence proof) -- the bar's action is disabled with the
  // reason, never a dead click and never a parallel write.
  const {
    selectedIds,
    handleSelectClick,
    handleToggleSelect,
    handleSelectAll,
    clearSelection,
    allSelected,
    someSelected,
  } = useRowSelection(visits);
  const actionFeedbackTimerRef = useRef(null);
  const [activeActionFeedback, setActiveActionFeedback] = useState(null);

  useEffect(() => {
    resetPagination();
    clearSelection();
  }, [clearSelection, filters, kpiFilter, resetPagination, sortConfig, viewMode]);

  // Wayfinding dock slate mirrors TodayHome's useRoleKind responder fork.
  const roleKind = React.useMemo(() => {
    if (isAdmin()) return 'admin';
    if (isOrgAdmin()) return 'org_admin';
    if (isProvider()) return isDriver() ? 'driver' : 'provider';
    return 'viewer';
  }, [isAdmin, isOrgAdmin, isProvider, isDriver]);
  const visibleModuleRail = React.useMemo(
    () => getConsoleModuleRailItems(roleKind),
    [roleKind]
  );

  useEffect(() => {
    return () => {
      if (actionFeedbackTimerRef.current) {
        window.clearTimeout(actionFeedbackTimerRef.current);
      }
    };
  }, []);

  const markActionFeedback = useCallback((actionId) => {
    if (!actionId) return;
    if (actionFeedbackTimerRef.current) {
      window.clearTimeout(actionFeedbackTimerRef.current);
    }
    setActiveActionFeedback(actionId);
    actionFeedbackTimerRef.current = window.setTimeout(() => {
      setActiveActionFeedback(current => current === actionId ? null : current);
    }, 900);
  }, []);

  const handleCreate = useCallback(() => {
    markActionFeedback('create');
    toast.info('Visit changes unavailable', {
      description: VISIT_MUTATION_UNAVAILABLE_REASON,
    });
  }, [markActionFeedback]);

  const handleOpenFilters = useCallback(() => {
    markActionFeedback('filters');
    setFilterSheetOpen(true);
  }, [markActionFeedback]);

  const handleOpenAnalytics = useCallback(() => {
    markActionFeedback('analytics');
    setAnalyticsModalOpen(true);
  }, [markActionFeedback]);

  const handleView = useCallback((visit) => {
    markActionFeedback(`view-${visit?.id || 'unknown'}`);
    setFocusedVisitId(visit?.id || null);
    setSelectedVisit(visit);
    setModalMode('view');
  }, [markActionFeedback, setFocusedVisitId]);

  const handleEdit = useCallback((visit) => {
    markActionFeedback(`edit-${visit?.id || 'unknown'}`);
    setFocusedVisitId(visit?.id || null);
    toast.info('Visit changes unavailable', {
      description: VISIT_MUTATION_UNAVAILABLE_REASON,
    });
  }, [markActionFeedback, setFocusedVisitId]);

  const handleManageScheduledVisit = useCallback((visit) => {
    const permitted = canOpenScheduledVisitActions({
      visit,
      roleKind,
      profileId: profile?.id,
      actionsEnabled: scheduledActionsEnabled,
    });
    if (!permitted) return;
    markActionFeedback(`manage-${visit.id}`);
    setFocusedVisitId(visit.id);
    setSelectedVisit(visit);
    setModalMode('manage');
  }, [markActionFeedback, profile?.id, roleKind, scheduledActionsEnabled, setFocusedVisitId]);

  const canManageScheduledVisit = useCallback((visit) => canOpenScheduledVisitActions({
    visit,
    roleKind,
    profileId: profile?.id,
    actionsEnabled: scheduledActionsEnabled,
  }), [profile?.id, roleKind, scheduledActionsEnabled]);

  useVisitsRouteBridge({
    canCreate: canCreateVisits,
    canEdit: canEditVisits,
    canManageFocused: canManageScheduledVisit(focusedVisit),
    count: pagination.totalCount ?? visits.length,
    currentState: selectedKpiFilter,
    errorMessage: visitPageError,
    focusedVisit,
    loading,
    markActionFeedback,
    onCreate: handleCreate,
    onManageScheduledVisit: handleManageScheduledVisit,
    onOpenAnalytics: handleOpenAnalytics,
    onOpenFilters: handleOpenFilters,
    recent: visits,
    setEmergencyModal,
    stats: visitPageStats,
    viewMode,
  });

  const handleSort = useCallback((key) => {
    setSortConfig(current => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc'
    }));
  }, []);

  const handleModalClose = useCallback((shouldRefresh) => {
    setModalMode(null);
    setSelectedVisit(null);
    if (shouldRefresh) {
      fetchVisits();
    }
  }, [fetchVisits]);

  const handleVisitChanged = useCallback(async (result) => {
    if (!result?.id) return false;
    try {
      const fresh = await getScheduledVisitById(result.id);
      if (!fresh) throw new Error('Visit unavailable');
      setSelectedVisit(fresh);
      await fetchVisits();
      return true;
    } catch {
      // Accepted RPC result is not a failed write. Display server receipt, do not
      // invite duplicate command or keep obsolete management capabilities.
      setSelectedVisit(result);
      await fetchVisits();
      return false;
    }
  }, [fetchVisits]);
  const openLinkedRequest = useCallback(id=>{handleModalClose(false);navigate('/emergencies?id='+encodeURIComponent(id));},[handleModalClose,navigate]);
  const recordSheet=modalMode&&selectedVisit?<VisitRecordSheet key={selectedVisit.id} visit={selectedVisit} initialManage={modalMode==='manage'} onClose={handleModalClose} roleKind={roleKind} profileId={profile?.id} actionsEnabled={scheduledActionsEnabled} onChanged={handleVisitChanged} onOpenRequest={openLinkedRequest}/>:null;
  const renderVisitDetail=visit=><VisitRecordSheet key={visit.id} visit={visit} embedded roleKind={roleKind} profileId={profile?.id} actionsEnabled={scheduledActionsEnabled} onChanged={handleVisitChanged} onOpenRequest={openLinkedRequest}/>;
  const statisticsSheet=<VisitStatisticsSheet open={analyticsModalOpen} onClose={()=>setAnalyticsModalOpen(false)} stats={visitPageStats} viewMode={viewMode} loading={loading||isFetching} error={visitPageError}/>;
  const filterSchema = React.useMemo(() => [
    {
      key: 'search',
      type: 'text',
      label: 'Search Visits',
      placeholder: viewMode === 'scheduled'
        ? 'Search by ID, facility, clinician, or type...'
        : 'Search by ID, type, facility, practitioner, or room...'
    },
    {
      key: 'status',
      type: 'multiselect',
      label: 'Status',
      options: ['scheduled','in_progress','completed','cancelled'].map(value=>{
        const identity=getVisitStateIdentity(value);
        return {value,label:value==='cancelled'&&viewMode==='scheduled'?'Cancelled or missed':identity.label,icon:identity.icon,tone:identity.identityTone};
      })
    },
    ...(canReadAppointments ? [{
      key:'record_source',type:'multiselect',label:'Record category',
      options:[{value:'history',label:'Visit history',icon:Clock,tone:'muted'},{value:'scheduled',label:'Appointments',icon:Calendar,tone:'primary'}],
    }] : []),
    ...(viewMode !== 'scheduled' ? [{
      key:'visit_type',type:'multiselect',label:'Visit type',
      options:['Regular Checkup','Consultation','Follow-up','Emergency','Telehealth','Bed Booking','Ambulance Ride'].map(value=>({value,label:value})),
    }] : []),
    ...(viewMode !== 'all' ? [{
      key:'care_mode',type:'multiselect',label:'Appointment care type',
      options:[{value:'in_person',label:'In person'},{value:'telemedicine_async',label:'Async consult'}],
    }] : []),
    {
      key: 'date',
      type: 'date',
      label: viewMode === 'scheduled' ? 'Appointment date (UTC)' : 'Visit date (UTC)',
      placeholder: 'Select dates',
      shortcuts: [
        { label: 'Today', value: 'today' },
        { label: 'Next 7 Days', value: '7days' },
        { label: 'This Month', value: 'month' }
      ]
    }
  ], [viewMode,canReadAppointments]);

  // Header actions mirror the donor (Requests): the primary command is the dark
  // fg-on-bg pill in the top header, next to the header filter trigger. NOTE: the
  // donor's filter dot carries a colored glow -- banned by the neutral-shadow law;
  // the dot renders glow-free here (Requests cleans its own on DS adoption).
  const headerActions = React.useMemo(() => {
    if (!canCreateVisits) return null;
    return (
      <Button variant="navbar"
        onClick={handleCreate}
        data-state={modalMode === 'create' ? 'open' : 'idle'}
        
        aria-label="Schedule new visit"
        aria-haspopup="dialog"
        aria-expanded={modalMode === 'create'}
      >
        <Calendar className="mr-2 h-4 w-4" />
        New visit
      </Button>
    );
  }, [canCreateVisits, handleCreate, modalMode]);

  const filterButtonComponent = React.useMemo(() => (
    <Button
      variant="ghost"
      size="icon"
      onClick={handleOpenFilters}
      data-state={filterSheetOpen ? 'open' : 'idle'}
      className="squircle h-9 w-9 bg-muted/20 text-muted-foreground transition-all hover:bg-foreground/10 hover:text-foreground active:scale-95"
      aria-label="Filter visits"
      aria-haspopup="dialog"
      aria-expanded={filterSheetOpen}
    >
      <Filter className="h-4 w-4" />
      {hasActiveVisitFilters(filters) && (
        <span className="absolute right-2 top-2 h-2 w-2 rounded-pill bg-destructive" />
      )}
    </Button>
  ), [filterSheetOpen, filters, handleOpenFilters]);

  usePageHeader(
    'Visits',
    headerActions,
    null,
    filterButtonComponent
  );
  usePageFooter(null, 'status', false);
  usePageShell({ bleed: true, hideFab: true });

  if (isPhone || isTablet) {
    return (
      <div className="min-h-screen">
        <SEOHead title="Visits" description="Review visit records in your current scope." />
        <VisitDeepLinkNotice state={deepLinkState} onRetry={retryDeepLinkedVisit} />
        {isPhone ? (
        <MobileVisits
          visits={visits}
          loading={loading}
          isFetching={isFetching}
          count={pagination.totalCount ?? visits.length}
          statistics={visitPageStats}
          filters={filters}
          setFilters={setFilters}
          activeKpi={selectedKpiFilter}
          onKpiChange={setKpiFilter}
          onView={handleView}
          onEdit={handleEdit}
          onManageScheduledVisit={handleManageScheduledVisit}
          canManageScheduledVisit={canManageScheduledVisit}
          scheduledActionsEnabled={scheduledActionsEnabled}
          roleKind={roleKind}
          profileId={profile?.id}
          viewMode={viewMode}
          scheduledViewEnabled={scheduledCareRelease.scheduledVisitReads}
          onRefresh={fetchVisits}
          errorMessage={visitPageError}
          onRetry={fetchVisits}
          onViewAnalytics={handleOpenAnalytics}
          isAdmin={isAdmin()}
          isOrgAdmin={isOrgAdmin()}
          viewerIsDoctor={isProvider() && !isDriver()}
          canEdit={canEditVisits}
          canDelete={false}
          selectionEnabled={false}
          selectedIds={selectedIds}
          onSelect={handleToggleSelect}
          onSelectAll={handleSelectAll}
          onOpenFilters={handleOpenFilters}
          hasMore={pagination.hasNextPage}
          onLoadMore={pagination.nextPage}
        />
        ) : (
        <TabletVisits
          visits={visits}
          loading={loading}
          isFetching={isFetching}
          count={pagination.totalCount ?? visits.length}
          statistics={visitPageStats}
          filters={filters}
          setFilters={setFilters}
          activeKpi={selectedKpiFilter}
          onKpiChange={setKpiFilter}
          viewMode={viewMode}
          scheduledViewEnabled={scheduledCareRelease.scheduledVisitReads}
          onView={handleView}
          focusedVisit={focusedVisit}
          onFocusVisit={setFocusedVisitId}
          onRefresh={fetchVisits}
          errorMessage={visitPageError}
          onRetry={fetchVisits}
          onViewAnalytics={handleOpenAnalytics}
          onOpenFilters={handleOpenFilters}
          filterSheetOpen={filterSheetOpen}
          pagination={pagination}
          selectionEnabled={false}
          selectedIds={selectedIds}
          onSelect={handleToggleSelect}
          onSelectClick={handleSelectClick}
          onSelectAll={handleSelectAll}
          allSelected={allSelected}
          someSelected={someSelected}
          renderRecordDetail={renderVisitDetail}
          detail={(
            <VisitsDetailRail
              visit={focusedVisit}
              loading={loading}
              canEdit={canEditVisits}
              onView={handleView}
              onEdit={handleEdit}
              onManageScheduledVisit={handleManageScheduledVisit}
              canManageScheduledVisit={canManageScheduledVisit}
              activeActionFeedback={activeActionFeedback}
              embedded
            />
          )}
        />
        )}

        {/* Modals & Sheets */}
        {recordSheet}

        <EmergencyDetailsModal
          isOpen={emergencyModal.isOpen}
          onClose={() => setEmergencyModal(prev => ({ ...prev, isOpen: false }))}
          request={emergencyModal.request}
        />

        <FilterSheet
          isOpen={filterSheetOpen}
          onOpenChange={setFilterSheetOpen}
          filterSchema={filterSchema}
          onApply={next=>{setFilters(next);setKpiFilter('all');setSortConfig(visitSourceMode(next,canReadAppointments)==='scheduled'?{ key: 'scheduled_start_at', direction: 'asc' }:{key:'updated_at',direction:'desc'});}}
          initialValues={filters}
          resetValues={filters.search?{search:filters.search}:{}}
          resetLabel="Clear"
          viewToggle={null}
          isMobile={true}
          workflowPresentation
        />

        {statisticsSheet}

        
      </div>
    );
  }

  return (
    <div className="min-h-screen text-foreground">
      <SEOHead title="Visits" description="Review visit records in your current scope." />
      <VisitDeepLinkNotice state={deepLinkState} onRetry={retryDeepLinkedVisit} />

      <VisitsDesktopWorkspace
        visits={visits}
        loading={loading}
        isFetching={isFetching}
        stats={visitPageStats}
        filters={filters}
        setFilters={setFilters}
        kpiFilter={selectedKpiFilter}
        setKpiFilter={setKpiFilter}
        focusedVisit={focusedVisit}
        recordWorkflow={focusedVisit?renderVisitDetail(focusedVisit):null}
        setFocusedVisitId={setFocusedVisitId}
        canEdit={canEditVisits}
        canCreate={canCreateVisits}
        onView={handleView}
        onEdit={handleEdit}
        onManageScheduledVisit={handleManageScheduledVisit}
        canManageScheduledVisit={canManageScheduledVisit}
        scheduledActionsEnabled={scheduledActionsEnabled}
        roleKind={roleKind}
        profileId={profile?.id}
        viewMode={viewMode}
        scheduledViewEnabled={scheduledCareRelease.scheduledVisitReads}
        onCreate={handleCreate}
        pagination={pagination}
        openFilters={handleOpenFilters}
        filterSheetOpen={filterSheetOpen}
        loadError={visitPageError}
        onRetry={fetchVisits}
        onRefresh={fetchVisits}
        onViewAnalytics={handleOpenAnalytics}
        moduleRailItems={visibleModuleRail}
        routingPath={routingPath}
        onRailNavigate={handleRailNavigate}
        sortConfig={sortConfig}
        onSort={handleSort}
        activeActionFeedback={activeActionFeedback}
        selectable={false}
        selectedIds={selectedIds}
        onToggleSelect={handleToggleSelect}
        onSelectClick={handleSelectClick}
        onSelectAll={handleSelectAll}
        allSelected={allSelected}
        someSelected={someSelected}
      />


      {recordSheet}

      <EmergencyDetailsModal
        isOpen={emergencyModal.isOpen}
        onClose={() => setEmergencyModal(prev => ({ ...prev, isOpen: false }))}
        request={emergencyModal.request}
      />

      {statisticsSheet}

      <FilterSheet
        isOpen={filterSheetOpen}
        onOpenChange={setFilterSheetOpen}
        filterSchema={filterSchema}
        onApply={next=>{setFilters(next);setKpiFilter('all');setSortConfig(visitSourceMode(next,canReadAppointments)==='scheduled'?{ key: 'scheduled_start_at', direction: 'asc' }:{key:'updated_at',direction:'desc'});}}
        initialValues={filters}
          resetValues={filters.search?{search:filters.search}:{}}
          resetLabel="Clear"
        viewToggle={null}
        isMobile={isMobile}
        workflowPresentation
      />

      
    </div >
  );
};
