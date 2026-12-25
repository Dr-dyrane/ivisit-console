import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { useNavigation } from '../../../contexts/NavigationContext';
import { useAuth } from '../../../contexts/AuthContext';
import { getEmergencyRequest } from '../../../services/emergencyService';
import { getFilterTriggerState } from '../../console/ActivitySheet';
import { canActorCompleteEmergency } from './emergencyLifecyclePresentation';
import { hasActiveRequestFilters, REQUEST_FILTER_SCHEMA } from './requestPageModel';
import { useEmergencyRequestCommands } from './useEmergencyRequestCommands';
import { useEmergencyRequestsChrome } from './useEmergencyRequestsChrome';
import { useEmergencyRequestsQueryState } from './useEmergencyRequestsQueryState';
import { useEmergencyRequestsRealtime } from './useEmergencyRequestsRealtime';

export const useEmergencyRequestsController = () => {
  const {
    canOperateDispatch,
    isAdmin,
    isDispatcher,
    isOrgAdmin,
    isProvider,
    isDriver,
    profile,
    user,
    loading: authLoading,
  } = useAuth();
  const { isPhone, isTablet, isMobile } = useNavigation();
  const location = useLocation();
  const currentUser = useMemo(() => ({
    isAdmin: () => isAdmin(),
    isOrgAdmin: () => isOrgAdmin(),
    isDispatcher: () => isDispatcher(),
    canOperateDispatch: () => canOperateDispatch(),
    isProvider: () => isProvider(),
    canCompleteRequest: (request) => canActorCompleteEmergency(request, {
      canManage: canOperateDispatch(),
      isProvider: isProvider(),
      userId: user?.id,
    }),
    user,
    profile,
  }), [canOperateDispatch, isAdmin, isDispatcher, isOrgAdmin, isProvider, profile, user]);
  const authReady = Boolean(user?.id && profile?.role) && !authLoading;

  const {
    requests,
    loading,
    isFetching,
    isPlaceholderData,
    requestStats,
    filters,
    setFilters,
    selectedKpiFilter,
    setKpiFilter,
    pagination,
    loadError,
    fetchRequests,
    sortConfig,
    handleSort,
    queryFilter,
  } = useEmergencyRequestsQueryState({ authReady });

  const [selectedRequest, setSelectedRequest] = useState(null);
  const [focusedRequestId, setFocusedRequestId] = useState(null);
  const [isDetailsModalOpen, setIsDetailsModalOpen] = useState(false);
  const [isEmergencyModalOpen, setIsEmergencyModalOpen] = useState(false);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);

  const activeDetailRequest = useMemo(() => {
    if (!selectedRequest?.id) return selectedRequest;
    return requests.find((row) => row.id === selectedRequest.id) || selectedRequest;
  }, [requests, selectedRequest]);
  const focusedRequest = useMemo(() => (
    requests.find((request) => request.id === focusedRequestId) || requests[0] || null
  ), [focusedRequestId, requests]);
  const hasFilter = hasActiveRequestFilters(filters);
  const filterTriggerState = getFilterTriggerState({ isOpen: filterSheetOpen, hasFilter });

  useEmergencyRequestsRealtime();

  const handleCreateEmergency = useCallback(() => {
    if (!currentUser.isAdmin() && !currentUser.isOrgAdmin()) return;
    setSelectedRequest(null);
    setIsEmergencyModalOpen(true);
  }, [currentUser]);

  const handleOpenAnalytics = useCallback(() => {
    if (!requestStats) {
      const loadedCount = requests.length;
      toast.info('Statistics unavailable', {
        description: loadedCount > 0
          ? `${loadedCount} loaded request${loadedCount === 1 ? '' : 's'} are a preview, not complete statistics.`
          : 'Statistics are unavailable until the server summary loads.',
      });
      return;
    }
    setAnalyticsModalOpen(true);
  }, [requestStats, requests.length]);

  const {
    visibleModuleRail,
    routingPath,
    handleRailNavigate,
  } = useEmergencyRequestsChrome({
    isAdmin,
    isOrgAdmin,
    isProvider,
    isDriver,
    isDispatcher,
    currentUser,
    requestStats,
    requests,
    focusedRequest,
    pagination,
    loading,
    loadError,
    selectedKpiFilter,
    hasFilter,
    handleCreateEmergency,
    handleOpenAnalytics,
    setFilterSheetOpen,
  });

  const {
    handleDelete,
    handleDispatch,
    handleComplete,
    handleProcessCash,
    handleRetryPaymentUnavailable,
    dispatchPending,
    completePending,
    cancelPending,
    selectedIds,
    handleSelectClick,
    handleToggleSelect,
    handleSelectAll,
    clearSelection,
    handleBulkCancel,
    cancellableSelectedCount,
    confirmationModal,
    closeConfirmationModal,
    completeModal,
    closeCompleteModal,
    executeComplete,
  } = useEmergencyRequestCommands({
    requests,
    queryFilter,
    fetchRequests,
    isProvider,
    canOperateDispatch,
    user,
  });

  const detailBackRef = useRef(null);
  const handleViewDetails = useCallback((request, onReturn) => {
    detailBackRef.current = typeof onReturn === 'function' ? onReturn : null;
    setFocusedRequestId(request?.id || null);
    setSelectedRequest(request);
    setIsDetailsModalOpen(true);
  }, []);

  const openedDeepLinkRef = useRef(null);
  useEffect(() => {
    const requestId = new URLSearchParams(location.search).get('id');
    if (!requestId || !authReady || openedDeepLinkRef.current === requestId) return undefined;

    const loadedRequest = requests.find((request) => request.id === requestId || request.display_id === requestId);
    if (loadedRequest) {
      openedDeepLinkRef.current = requestId;
      handleViewDetails(loadedRequest);
      return undefined;
    }

    let active = true;
    // A list refresh can replace this effect before its scoped fetch resolves.
    // Only consume the link after an active effect has obtained the record;
    // otherwise the replacement effect incorrectly considers it already opened.
    getEmergencyRequest(requestId)
      .then((request) => {
        if (!active) return;
        openedDeepLinkRef.current = requestId;
        if (!request) {
          toast.info('Request is unavailable in your current scope.');
          return;
        }
        handleViewDetails(request);
      })
      .catch(() => {
        if (!active) return;
        openedDeepLinkRef.current = null;
        toast.error('Failed to load request details.');
      });

    return () => {
      active = false;
    };
  }, [authReady, handleViewDetails, location.search, requests]);

  const handleCloseEmergencyModal = useCallback(() => {
    setIsEmergencyModalOpen(false);
    fetchRequests();
  }, [fetchRequests]);

  const backDetailsModal = useCallback(() => {
    const restore = detailBackRef.current;
    detailBackRef.current = null;
    setIsDetailsModalOpen(false);
    setSelectedRequest(null);
    restore?.();
  }, []);

  const closeDetailsModal = useCallback((shouldRefresh) => {
    detailBackRef.current = null;
    setIsDetailsModalOpen(false);
    setSelectedRequest(null);
    if (shouldRefresh === true) fetchRequests();
  }, [fetchRequests]);

  return {
    isPhone,
    isTablet,
    isMobile,
    includeMine: isDriver(),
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
    dispatchPending,
    completePending,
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
    closeDetailsModal,
    backDetailsModal: detailBackRef.current ? backDetailsModal : undefined,
    isEmergencyModalOpen,
    selectedRequest,
    handleCloseEmergencyModal,
    confirmationModal,
    closeConfirmationModal,
    completeModal,
    closeCompleteModal,
    executeComplete,
    filterSchema: REQUEST_FILTER_SCHEMA,
  };
};
