import { resolveScopedRecordHandoff } from '../../../utils/scopedRecordHandoff';
import { usePublishNavigationCount } from '../../../hooks/usePublishNavigationCount';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { getConsoleModuleRailItems } from '../../../config/consoleModuleRail';
import { useAuth } from '../../../contexts/AuthContext';
import { useFocusedRecord } from '../../../contexts/FocusedRecordContext';
import { useNavigation } from '../../../contexts/NavigationContext';
import { usePagination } from '../../../hooks/usePagination';
import { useRowSelection } from '../../../hooks/useRowSelection';
import {
  useInvalidateSubscriptions,
  useSubscriptionsQuery,
} from '../../../hooks/useSubscriptionsQuery';
import { subscribeToSubscribers } from '../../../services/subscriptionService';
import { useWayfindingNav } from '../../console/WorkspaceStage';
import {
  buildSubscriptionAnalytics,
  buildSubscriptionQueryFilter,
  buildSubscriptionsRouteContext,
  buildVisibleSubscriptionStats,
  createSubscriptionFilters,
  EMPTY_SUBSCRIPTION_STATS,
  getSubscriptionRoleKind,
  hasActiveSubscriberFilters,
  SUBSCRIPTION_COMMAND_UNAVAILABLE_MESSAGE,
  SUBSCRIPTION_DEFAULT_SORT,
  SUBSCRIPTION_FILTER_SCHEMA,
  SUBSCRIPTION_PAGE_SIZE,
} from './subscriptionPageModel';

const createConfirmationState = () => ({
  isOpen: false,
  title: '',
  description: '',
  onConfirm: null,
  variant: 'destructive',
  confirmLabel: 'Delete',
});

export const useSubscriptionPageController = () => {
  const { profile, isAdmin, isOrgAdmin, isProvider, isDriver } = useAuth();
  const { isMobile } = useNavigation();
  const { routingPath, handleRailNavigate } = useWayfindingNav();

  const admin = isAdmin();
  const orgAdmin = isOrgAdmin();
  const provider = isProvider();
  const driver = isDriver();
  const canManageSubscribers = admin;

  const [selectedSubscriber, setSelectedSubscriber] = useState(null);
  const [modalMode, setModalMode] = useState(null);
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [sortConfig, setSortConfig] = useState(SUBSCRIPTION_DEFAULT_SORT);
  const [subscriptionCommandNotice, setSubscriptionCommandNotice] = useState(null);
  const [confirmationModal, setConfirmationModal] = useState(createConfirmationState);
  const [filters, setFilters] = useState(createSubscriptionFilters);
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);

  const pagination = usePagination(SUBSCRIPTION_PAGE_SIZE);
  const { resetPagination, setTotalCount } = pagination;
  const actorScope = JSON.stringify([profile?.id || null, profile?.organization_id || null, admin, orgAdmin, provider, driver]);
  const pagingScope = JSON.stringify([actorScope, isMobile]);
  const [previousPagingScope, setPreviousPagingScope] = useState(pagingScope);
  if (previousPagingScope !== pagingScope) {
    setPreviousPagingScope(pagingScope);
    resetPagination();
    setSelectedSubscriber(null);
    setModalMode(null);
    setFilterSheetOpen(false);
    setAnalyticsModalOpen(false);
  }
  const subscriptionQueryFilter = useMemo(() => ({ ...buildSubscriptionQueryFilter({
    filters,
    pagination: {
      currentPage: pagination.currentPage,
      itemsPerPage: pagination.itemsPerPage,
    },
    sortConfig, compact: isMobile,
  }), compact: isMobile, actorScope }), [filters, pagination.currentPage, pagination.itemsPerPage, sortConfig, isMobile, actorScope]);

  const {
    subscribers,
    count: subscriberCount,
    stats: subscriptionProjectionStats,
    loading,
    isFetching: subscriptionIsFetching,
    isPlaceholderData,
    denied: subscriptionDenied,
    error,
    refetch: fetchSubscribers,
  } = useSubscriptionsQuery(subscriptionQueryFilter);
  usePublishNavigationCount('/subscriptions', error || subscriptionDenied ? null : subscriptionProjectionStats?.exactCounts === true ? subscriptionProjectionStats.total : null,
    admin && !loading && !subscriptionIsFetching && !isPlaceholderData && !hasActiveSubscriberFilters(filters));
  const invalidateSubscriptions = useInvalidateSubscriptions();

  useEffect(() => {
    setTotalCount(subscriberCount);
  }, [setTotalCount, subscriberCount]);

  useEffect(() => {
    resetPagination();
  }, [filters, resetPagination, sortConfig.direction, sortConfig.key]);

  useEffect(() => {
    if (!canManageSubscribers) return undefined;
    return subscribeToSubscribers(() => invalidateSubscriptions());
  }, [canManageSubscribers, invalidateSubscriptions]);

  const handleSubscriptionCommandUnavailable = useCallback(() => {
    setSubscriptionCommandNotice(SUBSCRIPTION_COMMAND_UNAVAILABLE_MESSAGE);
    toast.info(SUBSCRIPTION_COMMAND_UNAVAILABLE_MESSAGE);
    return false;
  }, []);

  useEffect(() => {
    const handleOpenModal = () => {
      handleSubscriptionCommandUnavailable();
    };
    const handleOpenFocusedRecord = (event) => {
      const ready = canManageSubscribers && !loading && !subscriptionIsFetching && !isPlaceholderData && !error && !subscriptionDenied;
      const subscriber = resolveScopedRecordHandoff(event.detail, subscribers, ready);
      if (!subscriber) return;
      setSelectedSubscriber(subscriber);
      setModalMode('view');
    };

    window.addEventListener('openSubscriptionModal', handleOpenModal);
    window.addEventListener('openFocusedSubscriptionRecord', handleOpenFocusedRecord);
    return () => {
      window.removeEventListener('openSubscriptionModal', handleOpenModal);
      window.removeEventListener('openFocusedSubscriptionRecord', handleOpenFocusedRecord);
    };
  }, [handleSubscriptionCommandUnavailable, canManageSubscribers, loading, subscriptionIsFetching, isPlaceholderData, error, subscriptionDenied, subscribers]);

  useEffect(() => {
    const handleOpenAnalytics = () => {
      setAnalyticsModalOpen(true);
    };
    const handleOpenFilters = () => setFilterSheetOpen(true);
    window.addEventListener('openAnalyticsModal', handleOpenAnalytics);
    window.addEventListener('openSubscriberFilters', handleOpenFilters);
    return () => { window.removeEventListener('openAnalyticsModal', handleOpenAnalytics); window.removeEventListener('openSubscriberFilters', handleOpenFilters); };
  }, []);

  const desktopSubscribers = useMemo(
    () => (Array.isArray(subscribers) ? subscribers : []),
    [subscribers]
  );
  const mobileVisibleSubscribers = desktopSubscribers;
  const visibleSubscriberRows = isMobile ? mobileVisibleSubscribers : desktopSubscribers;
  const subscriptionStatsUnavailable = Boolean(
    !subscriptionDenied
    && !error
    && subscriptionProjectionStats?.available === false
  );
  const subscriptionDisplayStats = useMemo(() => (
    subscriptionStatsUnavailable
      ? buildVisibleSubscriptionStats(visibleSubscriberRows, subscriptionProjectionStats?.reason)
      : (subscriptionProjectionStats || EMPTY_SUBSCRIPTION_STATS)
  ), [subscriptionProjectionStats, subscriptionStatsUnavailable, visibleSubscriberRows]);
  const subscriptionAnalytics = useMemo(() => buildSubscriptionAnalytics({
    displayStats: subscriptionDisplayStats,
    subscriberCount,
    statsUnavailable: subscriptionStatsUnavailable,
  }), [subscriberCount, subscriptionDisplayStats, subscriptionStatsUnavailable]);

  const selection = useRowSelection(visibleSubscriberRows);
  const { clearSelection } = selection;

  useEffect(() => {
    clearSelection();
  }, [clearSelection, filters, sortConfig.direction, sortConfig.key]);

  useEffect(() => {
    if (!isMobile) clearSelection();
  }, [clearSelection, isMobile, pagination.currentPage]);

  const roleKind = useMemo(() => getSubscriptionRoleKind({
    admin,
    orgAdmin,
    provider,
    driver,
  }), [admin, driver, orgAdmin, provider]);
  const moduleRailItems = useMemo(() => getConsoleModuleRailItems(roleKind), [roleKind]);

  const {
    focusedRecord: focusedSubscriber,
    setFocused,
    isFocused,
  } = useFocusedRecord('subscriptions', visibleSubscriberRows);

  const subscriptionsRouteContext = useMemo(() => buildSubscriptionsRouteContext({
    subscribers,
    focusedSubscriber,
    subscriberCount,
    displayStats: subscriptionDisplayStats,
    statsUnavailable: subscriptionStatsUnavailable,
    loading,
    error,
  }), [
    error,
    focusedSubscriber,
    loading,
    subscriberCount,
    subscribers,
    subscriptionDisplayStats,
    subscriptionStatsUnavailable,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const publishSubscriptionsRouteContext = () => {
      window.dispatchEvent(new CustomEvent('subscriptionsRouteContextUpdated', {
        detail: subscriptionsRouteContext,
      }));
    };

    publishSubscriptionsRouteContext();
    window.addEventListener('requestSubscriptionsRouteContext', publishSubscriptionsRouteContext);
    return () => {
      window.removeEventListener('requestSubscriptionsRouteContext', publishSubscriptionsRouteContext);
    };
  }, [subscriptionsRouteContext]);

  const handleView = useCallback((subscriber) => {
    const record=resolveScopedRecordHandoff(subscriber,visibleSubscriberRows,canManageSubscribers && !loading && !subscriptionIsFetching && !isPlaceholderData && !subscriptionDenied && !error);
    if(!record) return;
    if(!isFocused(record.id)) setFocused(record.id);
    setSelectedSubscriber(record);
    setModalMode('view');
  }, [isFocused, setFocused, visibleSubscriberRows, canManageSubscribers, loading, subscriptionIsFetching, isPlaceholderData, subscriptionDenied, error]);

  const handleViewAnalytics = useCallback(() => {
    setAnalyticsModalOpen(true);
  }, []);

  const handleSort = useCallback((key) => {
    setSortConfig((previous) => ({
      key,
      direction: previous.key === key && previous.direction === 'desc' ? 'asc' : 'desc',
    }));
  }, []);

  const clearFilters = useCallback(() => {
    setFilters(createSubscriptionFilters());
  }, []);

  const handleOpenFilters = useCallback(() => {
    setFilterSheetOpen(true);
  }, []);

  const handleCreate = useCallback(() => {
    handleSubscriptionCommandUnavailable();
  }, [handleSubscriptionCommandUnavailable]);

  const handleDelete = useCallback(() => {
    handleSubscriptionCommandUnavailable();
  }, [handleSubscriptionCommandUnavailable]);

  const handleSave = useCallback(() => {
    handleSubscriptionCommandUnavailable();
  }, [handleSubscriptionCommandUnavailable]);

  return {
    isMobile,
    role: {
      canManageSubscribers,
      roleKind,
    },
    data: {
      subscribers,
      desktopSubscribers,
      mobileVisibleSubscribers,
      visibleSubscriberRows,
      subscriberCount,
      subscriptionDisplayStats,
      subscriptionStatsUnavailable,
      subscriptionAnalytics,
      subscriptionDenied,
      loading,
      subscriptionIsFetching,
      error,
      fetchSubscribers,
    },
    state: {
      selectedSubscriber,
      modalMode,
      analyticsModalOpen,
      sortConfig,
      subscriptionCommandNotice,
      confirmationModal,
      filters,
      filterSheetOpen,
      hasSubscriberFilters: hasActiveSubscriberFilters(filters),
      focusedSubscriber,
    },
    setters: {
      setModalMode,
      setAnalyticsModalOpen,
      setConfirmationModal,
      setFilters,
      setFilterSheetOpen,
    },
    actions: {
      handleSubscriptionCommandUnavailable,
      handleCreate,
      handleView,
      handleDelete,
      handleViewAnalytics,
      handleSave,
      handleSort,
      clearFilters,
      handleOpenFilters,
      setFocused,
    },
    selection,
    pagination,
    filterSchema: SUBSCRIPTION_FILTER_SCHEMA,
    wayfinding: {
      moduleRailItems,
      routingPath,
      handleRailNavigate,
    },
  };
};
