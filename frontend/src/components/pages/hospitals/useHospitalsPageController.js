import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { hashKey, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { canPreviewHospitalCreate } from './hospitalCreateModel';
import { canLiveHospitalCreate,liveHospitalCreateEnabled } from './hospitalCreateLiveService';
import { supabase, demoPreviewEnabled } from '../../../lib/supabase';
import { usePagination } from '../../../hooks/usePagination';
import { seedClampedHospitalPrefix, useHospitalsQuery } from '../../../hooks/useHospitalsQuery';
import { applyOptimisticUpsert, useHospitalsMutations } from '../../../hooks/useHospitalsMutations';
import { usePublishNavigationCount } from '../../../hooks/usePublishNavigationCount';
import { useNavigation } from '../../../contexts/NavigationContext';
import { getHospitalSetupIntent } from '../today/hospitalSetupModel';
import { getHospitalCopilotIntent } from '../../../features/copilot/hospitalIntent';
import { useAuth } from '../../../contexts/AuthContext';
import { useFocusedRecord } from '../../../contexts/FocusedRecordContext';
import { useRowSelection } from '../../../hooks/useRowSelection';
import { createNotification, NotificationActions, NotificationTypes } from '../../../services/notificationService';
import { getHospital, updateHospital } from '../../../services/hospitalsService';
import { isQueryAbortError } from '../../../services/queryAbort';
import { handleApiError } from '../../../utils/errorHandler';
import { getConsoleModuleRailItems } from '../../../config/consoleModuleRail';
import { useWayfindingNav } from '../../console/WorkspaceStage';
import {
  buildHospitalQueryFilter,
  canActorEditHospital,
  buildHospitalPanelContext,
  getHospitalRoleKind,
  HOSPITAL_DEFAULT_SORT,
  HOSPITAL_FILTER_SCHEMA,
  HOSPITAL_PAGE_SIZE,
  hasActiveHospitalFilters,
} from './hospitalPageModel';

const EMPTY_ORGANIZATION_SCOPE = '00000000-0000-0000-0000-000000000000';

export const useHospitalsPageController = () => {
  const { isAdmin, isOrgAdmin, isProvider, isDriver, orgId, profile } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { isMobile } = useNavigation();
  const { routingPath, handleRailNavigate } = useWayfindingNav();

  const admin = isAdmin();
  const orgAdmin = isOrgAdmin();
  const provider = isProvider();
  const driver = isDriver();
  const canEditHospitals = admin || orgAdmin;
  const canCreate = canPreviewHospitalCreate(demoPreviewEnabled,profile) || (!demoPreviewEnabled && canLiveHospitalCreate(liveHospitalCreateEnabled,profile));
  const organizationScopeId = admin ? null : (orgId || EMPTY_ORGANIZATION_SCOPE);

  const copilotIntent = useMemo(() => orgAdmin ? (getHospitalSetupIntent(profile, location.search)||getHospitalCopilotIntent(profile, location.search)) : null, [orgAdmin, profile, location.search]);

  const [createSheetOpen, setCreateSheetOpen] = useState(false);
  const [selectedHospital, setSelectedHospital] = useState(null);
  const [modalMode, setModalMode] = useState(null);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [filters, setFilters] = useState({});
  // A single status selection survives rotation and desktop/tablet transitions.
  const kpiFilter = filters.verified ? 'verified' : (Array.isArray(filters.status) ? (filters.status.length===1?filters.status[0]:'all') : (filters.status||'all'));
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [activeActionFeedback, setActiveActionFeedback] = useState(null);
  const [sortConfig, setSortConfig] = useState(HOSPITAL_DEFAULT_SORT);

  const pagination = usePagination(HOSPITAL_PAGE_SIZE);
  const { resetPagination, setTotalCount } = pagination;
  // Actor identity belongs to the query cache as well as its RLS filter.
  // Switching actor or window/prefix mode starts at page one before any child commits.
  const actorScope = JSON.stringify([profile?.id || null, admin, orgAdmin, provider, driver, organizationScopeId]);
  const pagingScope = JSON.stringify([actorScope, isMobile]);
  const [previousPagingScope, setPreviousPagingScope] = useState(pagingScope);
  if (previousPagingScope !== pagingScope) {
    if (JSON.parse(previousPagingScope)[0] !== actorScope) {
      setSelectedHospital(null);
      setModalMode(null);
      setCreateSheetOpen(false);
      setFilterSheetOpen(false);
      setAnalyticsModalOpen(false);
    }
    setPreviousPagingScope(pagingScope);
    resetPagination();
  }
  const isMountedRef = useRef(false);
  const consumedCreateLink = useRef(null);
  const actionFeedbackTimerRef = useRef(null);
  const lastInsertToastAtRef = useRef(0);

  const canEditHospital = useCallback((hospital) => canActorEditHospital({
    admin,
    orgAdmin,
    orgId,
  }, hospital), [admin, orgAdmin, orgId]);

  const roleKind = useMemo(() => getHospitalRoleKind({
    admin,
    orgAdmin,
    provider,
    driver,
  }), [admin, orgAdmin, provider, driver]);

  const visibleModuleRail = useMemo(
    () => getConsoleModuleRailItems(roleKind),
    [roleKind]
  );

  const queryFilter = useMemo(() => {
    const nextFilter = buildHospitalQueryFilter({
      filters,
      kpiFilter,
      itemsPerPage: pagination.itemsPerPage,
      offset: pagination.paginationRange.start,
      sortConfig,
      compact: isMobile,
      currentPage: pagination.currentPage,
    });
    const scopedFilter = { ...nextFilter, actorScope, compact: isMobile };

    if (admin) return scopedFilter;

    return {
      ...scopedFilter,
      filters: { ...nextFilter.filters, organization_id: organizationScopeId },
      statsFilters: { ...nextFilter.statsFilters, organization_id: organizationScopeId },
    };
  }, [
    admin,
    actorScope,
    isMobile,
    filters,
    kpiFilter,
    organizationScopeId,
    pagination.itemsPerPage,
    pagination.currentPage,
    pagination.paginationRange.start,
    sortConfig,
  ]);

  const {
    hospitals,
    count,
    stats: hospitalPageStats,
    loading,
    isFetching,
    isPlaceholderData,
    error: queryError,
    refetch,
  } = useHospitalsQuery(queryFilter);

  usePublishNavigationCount('/hospitals', queryError ? null : hospitalPageStats?.exactCounts === true ? hospitalPageStats.total : null,
    !loading && !isFetching && !isPlaceholderData && !hasActiveHospitalFilters(filters) && (admin || Boolean(orgId)));
  const hospitalPageError = queryError ? 'Hospitals could not load. Try again.' : null;
  const fetchHospitals = refetch;

  const { focusedRecord, setFocused, isFocused } = useFocusedRecord('hospitals', hospitals);
  const focusedHospital = focusedRecord;

  const setKeyboardFocusedId = useCallback((id) => {
    if (id == null) {
      setFocused(null);
      return;
    }
    if (focusedHospital?.id !== id) {
      setFocused(id);
    }
  }, [focusedHospital, setFocused]);

  const {
    selectedIds,
    handleSelectClick,
    handleToggleSelect,
    handleSelectAll,
    clearSelection,
    allSelected,
    someSelected,
  } = useRowSelection(hospitals);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      if (actionFeedbackTimerRef.current) {
        window.clearTimeout(actionFeedbackTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (loading || isPlaceholderData || queryError) return;
    const lastPage = Math.max(1, Math.ceil(count / pagination.itemsPerPage));
    if (isMobile && pagination.currentPage > lastPage) {
      // The refreshed prefix already contains the authoritative smaller set.
      // Seed the exact clamped cache key before its render; do not resurrect a
      // previous page or briefly erase rows after a retirement.
      seedClampedHospitalPrefix(queryClient, queryFilter, lastPage * pagination.itemsPerPage);
    }
    setTotalCount(count);
  }, [count, loading, isPlaceholderData, queryError, setTotalCount, isMobile,
    pagination.currentPage, pagination.itemsPerPage, queryClient, queryFilter]);

  const markActionFeedback = useCallback((actionId) => {
    if (!actionId) return;
    if (actionFeedbackTimerRef.current) {
      window.clearTimeout(actionFeedbackTimerRef.current);
    }
    setActiveActionFeedback(actionId);
    actionFeedbackTimerRef.current = window.setTimeout(() => {
      setActiveActionFeedback((current) => (current === actionId ? null : current));
    }, 900);
  }, []);

  const handleApplyFilters = useCallback((nextFiltersOrUpdater) => {
    resetPagination();
    setFilters((currentFilters) => (
      typeof nextFiltersOrUpdater === 'function'
        ? nextFiltersOrUpdater(currentFilters)
        : (nextFiltersOrUpdater || {})
    ));
  }, [resetPagination]);

  const handleKpiFilterChange = useCallback((nextFilter) => {
    resetPagination();
    setFilters(previous=>{
      const {status: _status,verified: _verified,...rest}=previous;
      if(nextFilter==='verified')return {...rest,verified:true};
      if(nextFilter==='all')return rest;
      return {...rest,status:nextFilter};
    });
  }, [resetPagination]);

  useEffect(() => {
    let active = true;

    const realtimeScope = !admin
      ? { filter: `organization_id=eq.${organizationScopeId}` }
      : {};
    const channel = supabase
      .channel('hospitals_page_changes')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'hospitals',
        ...realtimeScope,
      }, () => {
        if (active && isMountedRef.current) {
          queryClient.invalidateQueries({ queryKey: ['hospitals'] });
        }
      })
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'hospitals',
        ...realtimeScope,
      }, (payload) => {
        if (!active || !isMountedRef.current || payload?.eventType !== 'INSERT') return;
        const now = Date.now();
        if (now - lastInsertToastAtRef.current < 10000) return;
        lastInsertToastAtRef.current = now;
        toast('New facility added', payload?.new?.name ? { description: payload.new.name } : undefined);
      })
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [admin, organizationScopeId, queryClient]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const hospitalId = params.get('id') || copilotIntent?.hospitalId;
    if (!hospitalId) return undefined;

    let active = true;
    const controller = new AbortController();
    getHospital(hospitalId, {
      abortSignal: controller.signal,
      organizationId: organizationScopeId,
    })
      .then((specificHospital) => {
        if (!active || !isMountedRef.current || !specificHospital) return;
        if (copilotIntent && !canEditHospital(specificHospital)) return;
        setFocused(specificHospital.id);
        setSelectedHospital(specificHospital);
        setModalMode('view');
      })
      .catch((error) => {
        if (isQueryAbortError(error)) return;
        handleApiError(error, 'fetch');
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [location.search, organizationScopeId, setFocused, copilotIntent, canEditHospital]);

  const handleFacilityApprovals = useCallback(() => {
    markActionFeedback('facility-approvals');
    navigate('/verification?queue=organizations');
  }, [markActionFeedback, navigate]);

  const handleCreateUnavailable = useCallback(() => {
    markActionFeedback('create-unavailable');
    toast.info('Add facility is unavailable');
  }, [markActionFeedback]);

  const handleOpenCreate = useCallback(() => {
    if (!canCreate) return handleCreateUnavailable();
    if (modalMode === 'edit') return toast.info('Finish editing the hospital before adding another.');
    setCreateSheetOpen(true);
  }, [canCreate, handleCreateUnavailable, modalMode]);

  const handleOpenFilters = useCallback(() => {
    markActionFeedback('filters');
    setFilterSheetOpen(true);
  }, [markActionFeedback]);

  const handleOpenAnalytics = useCallback(() => {
    markActionFeedback('analytics');
    setAnalyticsModalOpen(true);
  }, [markActionFeedback]);

  const hospitalPanelContext = useMemo(() => buildHospitalPanelContext({
    stats: hospitalPageStats,
    hospitals,
    focusedHospital,
    totalCount: pagination.totalCount,
    loading,
    errorMessage: hospitalPageError,
    currentState: kpiFilter,
    canEdit: canEditHospitals,
    canAdd: canCreate,
    canReviewApprovals: admin || orgAdmin,
  }), [
    canEditHospitals, canCreate, admin, orgAdmin,
    focusedHospital,
    hospitalPageError,
    hospitalPageStats,
    hospitals,
    kpiFilter,
    loading,
    pagination.totalCount,
  ]);

  const publishHospitalsRouteContext = useCallback(() => {
    if (typeof window === 'undefined') return;

    window.dispatchEvent(new CustomEvent('hospitalsRouteContextUpdated', {
      detail: hospitalPanelContext,
    }));
  }, [hospitalPanelContext]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    publishHospitalsRouteContext();
    window.addEventListener('requestHospitalsRouteContext', publishHospitalsRouteContext);

    return () => {
      window.removeEventListener('requestHospitalsRouteContext', publishHospitalsRouteContext);
    };
  }, [publishHospitalsRouteContext]);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (profile && params.get('add') === 'true' && consumedCreateLink.current !== location.key) {
      consumedCreateLink.current = location.key;
      handleOpenCreate();
    }
  }, [handleOpenCreate, location.search, location.key, profile]);

  useEffect(() => {
    const handleOpenModal = () => handleOpenCreate();

    window.addEventListener('openHospitalModal', handleOpenModal);
    window.addEventListener('openFilters', handleOpenFilters);
    window.addEventListener('openAnalyticsModal', handleOpenAnalytics);

    return () => {
      window.removeEventListener('openHospitalModal', handleOpenModal);
      window.removeEventListener('openFilters', handleOpenFilters);
      window.removeEventListener('openAnalyticsModal', handleOpenAnalytics);
    };
  }, [handleOpenCreate, handleOpenAnalytics, handleOpenFilters]);

  const handleView = useCallback((hospital) => {
    markActionFeedback(`view-${hospital?.id || 'unknown'}`);
    if (hospital?.id) setFocused(hospital.id);
    setSelectedHospital(hospital);
    setModalMode('view');
  }, [markActionFeedback, setFocused]);

  const handleEdit = useCallback((hospital) => {
    if (!canEditHospital(hospital)) {
      if(hospital?.retired_at)toast.info('Retired facilities are read-only');
      else toast.info('Edit is limited to facilities in your organization');
      return;
    }
    markActionFeedback(`edit-${hospital?.id || 'unknown'}`);
    if (hospital?.id) setFocused(hospital.id);
    setSelectedHospital(hospital);
    setModalMode('edit');
  }, [canEditHospital, markActionFeedback, setFocused]);

  const handleClearFilters = useCallback(() => {
    handleKpiFilterChange('all');
    handleApplyFilters({});
  }, [handleApplyFilters, handleKpiFilterChange]);

  const handleSort = useCallback((key) => {
    resetPagination();
    setSortConfig((current) => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
    }));
  }, [resetPagination]);

  const updateHospitalMutation = useHospitalsMutations({
    mutationFn: (formData) => updateHospital(selectedHospital.id, formData),
    applyOptimistic: applyOptimisticUpsert,
    filter: queryFilter,
  });

  const handleSave = useCallback(async (formData, {quietReceipt=false}={}) => {
    try {
      if (modalMode !== 'edit' || !selectedHospital?.id) {
        throw new Error('Facility edit requires a selected facility');
      }

      const updatedHospital = await updateHospitalMutation.mutateAsync({ ...formData, id: selectedHospital.id });
      if (updatedHospital?.id !== selectedHospital.id ||
        Object.entries(formData).some(([key,value]) => JSON.stringify(updatedHospital[key]) !== JSON.stringify(value))) {
        throw new Error('Facility update not confirmed in returned record');
      }
      const updatedHospitalName = formData.name || selectedHospital.name || 'Facility';

      try {
        await createNotification(
          NotificationTypes.HOSPITAL,
          NotificationActions.UPDATED,
          updatedHospital?.id || selectedHospital.id,
          { message: `${updatedHospitalName} has been updated` }
        );
      } catch (notifyError) {
        console.warn('Save succeeded but notification failed:', notifyError);
      }

      if(!quietReceipt)toast.success('Facility updated');
      return true;
    } catch (error) {
      console.error('Error saving hospital:', error);
      toast.error('Facility update could not be confirmed. Refresh the facility before trying again.');
      throw error;
    }
  }, [modalMode, selectedHospital, updateHospitalMutation, hospitals]);

  const handleModalClose = useCallback(() => {
    setModalMode(null);
    setSelectedHospital(null);
  }, []);

  return {
    isMobile,
    role: {
      actorScope,
      admin,
      orgAdmin,
      canEditHospitals,
      hospitalOperatorProfile: orgAdmin ? profile : null,
      canPreviewCreate: canCreate,
      canReviewFacilityApprovals: admin,
      canEditHospital,
    },
    data: {
      pagingScope: hashKey([queryFilter.actorScope, queryFilter.compact, queryFilter.filters, queryFilter.statsFilters, queryFilter.sortKey, queryFilter.sortDirection]),
      hospitals,
      hospitalPageStats,
      loading,
      isFetching,
      hospitalPageError,
      fetchHospitals,
    },
    createJourney: {open:createSheetOpen,setOpen:setCreateSheetOpen,profile},
    state: {
      selectedHospital,
      copilotIntent,
      modalMode,
      filterSheetOpen,
      filters,
      kpiFilter,
      analyticsModalOpen,
      activeActionFeedback,
      sortConfig,
      focusedHospital,
    },
    setters: {
      setFilterSheetOpen,
      setAnalyticsModalOpen,
    },
    actions: {
      handleApplyFilters,
      handleKpiFilterChange,
      handleFacilityApprovals,
      handleOpenCreate,
      handleOpenFilters,
      handleOpenAnalytics,
      handleView,
      handleEdit,
      handleClearFilters,
      handleSort,
      handleSave,
      handleModalClose,
      setFocused,
      isFocused,
      setKeyboardFocusedId,
    },
    selection: {
      selectedIds,
      handleSelectClick,
      handleToggleSelect,
      handleSelectAll,
      clearSelection,
      allSelected,
      someSelected,
    },
    pagination,
    filterSchema: HOSPITAL_FILTER_SCHEMA,
    wayfinding: {
      visibleModuleRail,
      routingPath,
      handleRailNavigate,
    },
  };
};
