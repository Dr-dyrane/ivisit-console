import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { usePublishNavigationCount } from '../../../hooks/usePublishNavigationCount';
import { toast } from 'sonner';
import { useFocusedRecord } from '../../../contexts/FocusedRecordContext';
import { usePagination } from '../../../hooks/usePagination';
import { useRowSelection } from '../../../hooks/useRowSelection';
import { getPricingPageData } from '../../../services/pricingService';
import {
  buildPricingAnalytics,
  buildPricingPageQuery,
  buildPricingRouteContext,
  createPricingDesktopFilters,
  EMPTY_PRICING_PROJECTION,
  EMPTY_PRICING_SUMMARY,
  getPricingRoleKind,
  normalizePricingProjection,
  PRICING_SCOPE_UNAVAILABLE_MESSAGE,
} from './pricingPageModel';

export const usePricingPageController = ({
  profile,
  admin,
  orgAdmin,
  provider,
  driver,
  isMobile,
}) => {
  const [loading, setLoading] = useState(true);
  const [loadedPricing, setPricing] = useState([]);
  const [confirmedScopeKey, setConfirmedScopeKey] = useState(null);
  const [loadError, setLoadError] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeTab, setActiveTab] = useState('all');
  const [kpiFilter, setKpiFilter] = useState('all');
  const [sortConfig, setSortConfig] = useState({ key: 'updated_at', direction: 'desc' });
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [actionNotice, setActionNotice] = useState('');
  const [mobileLoadingMore, setMobileLoadingMore] = useState(false);
  const [loadedProjection, setPricingProjection] = useState(EMPTY_PRICING_PROJECTION);
  const pagination = usePagination(12,{accumulates:true});
  const {
    currentPage,
    hasNextPage,
    itemsPerPage,
    nextPage,
    resetPagination,
    setTotalCount,
  } = pagination;
  const isMountedRef = useRef(false);
  const fetchRequestRef = useRef(0);

  // A linked organization can request its bounded projection; an unlinked
  // org admin must never fall through to a platform-wide null selector.
  // Retained snapshots are visible only to the same authorized scope.
  const organizationId = typeof profile?.organization_id === 'string' && profile.organization_id.trim()
    ? profile.organization_id : null;
  const scopeKey = admin ? 'platform' : orgAdmin && organizationId ? `org:${organizationId}` : null;
  const canSelectPricing = Boolean(scopeKey);
  const sameScope = Boolean(scopeKey && scopeKey === confirmedScopeKey);
  const pricing = useMemo(() => sameScope ? loadedPricing : [], [sameScope, loadedPricing]);
  const pricingProjection = sameScope ? loadedProjection : EMPTY_PRICING_PROJECTION;
  const pricingSummary = pricingProjection.summary || EMPTY_PRICING_SUMMARY;
  usePublishNavigationCount('/pricing', loadError ? null : pricingSummary.exactCounts === true ? pricingSummary.facetCounts?.all : null,
    !loading && activeTab === 'all' && !searchTerm.trim() && (admin || (orgAdmin && Boolean(profile?.organization_id))));
  const pricingTotalCount = pricingProjection.totalCount || 0;
  const roleKind = useMemo(() => getPricingRoleKind({
    admin,
    orgAdmin,
    provider,
    driver,
  }), [admin, driver, orgAdmin, provider]);

  const pricingAnalytics = useMemo(() => buildPricingAnalytics({
    summary: pricingSummary,
    totalCount: pricingTotalCount,
  }), [pricingSummary, pricingTotalCount]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      fetchRequestRef.current += 1;
    };
  }, []);

  const fetchPricing = useCallback(async () => {
    const requestId = fetchRequestRef.current + 1;
    fetchRequestRef.current = requestId;
    const canUpdateRouteState = () => (
      isMountedRef.current && fetchRequestRef.current === requestId
    );
    if (!canUpdateRouteState()) return;
    if (!scopeKey) {
      setConfirmedScopeKey(null);
      setTotalCount(0);
      setLoadError(orgAdmin ? 'Pricing is unavailable until your organization is linked.' : 'Pricing access is unavailable.');
      setLoading(false);
      setMobileLoadingMore(false);
      return;
    }

    setLoading(true);
    setLoadError(null);
    try {
      const projection = normalizePricingProjection(await getPricingPageData(
        buildPricingPageQuery({
          activeTab,
          organizationId: admin ? null : organizationId,
          searchTerm,
          kpiFilter,
          sortDirection: sortConfig.direction,
          isMobile:true,
          currentPage,
          itemsPerPage,
        }),
      ));

      if (!canUpdateRouteState()) return;
      setPricing(projection.rows);
      setPricingProjection(projection);
      setConfirmedScopeKey(scopeKey);
      setTotalCount(projection.totalCount || 0);
    } catch (error) {
      if (!canUpdateRouteState()) return;
      console.error('Error fetching pricing:', error);
      toast.error('Failed to load pricing data');
      setLoadError('Pricing rules could not load. Try again.');
    } finally {
      if (canUpdateRouteState()) {
        setLoading(false);
        setMobileLoadingMore(false);
      }
    }
  }, [
    activeTab,
    admin,
    isMobile,
    kpiFilter,
    orgAdmin,
    organizationId,
    scopeKey,
    currentPage,
    itemsPerPage,
    searchTerm,
    setTotalCount,
    sortConfig.direction,
  ]);

  useEffect(() => {
    resetPagination();
    setMobileLoadingMore(false);
  }, [
    activeTab,
    kpiFilter,
    resetPagination,
    searchTerm,
  ]);

  useEffect(() => {
    fetchPricing();
  }, [fetchPricing]);

  const showPricingCommandUnavailable = useCallback(() => {
    setActionNotice(PRICING_SCOPE_UNAVAILABLE_MESSAGE);
    toast.info(PRICING_SCOPE_UNAVAILABLE_MESSAGE);
  }, []);

  const handleOpenPricingStats = useCallback(() => {
    setAnalyticsModalOpen(true);
  }, []);

  const filteredPricing = pricing;
  const paginatedPricing = pricing;
  const { focusedRecord: focusedPrice, setFocused } = useFocusedRecord(
    'pricing',
    pricing,
  );
  const selection = useRowSelection(paginatedPricing);
  const { clearSelection } = selection;

  useEffect(() => {
    clearSelection();
  }, [
    activeTab,
    kpiFilter,
    searchTerm,
    clearSelection,
    sortConfig.direction,
  ]);

  const handleMobileLoadMore = useCallback(() => {
    if (loading || !hasNextPage) return;
    setMobileLoadingMore(true);
    nextPage();
  }, [hasNextPage, loading, nextPage]);

  const hasPricingRows = paginatedPricing.length > 0;
  const initialLoading = loading && !hasPricingRows;
  const isFetching = loading && hasPricingRows;
  const mobileIsFetching = isFetching && !mobileLoadingMore;

  const desktopFilters = useMemo(() => createPricingDesktopFilters({
    searchTerm,
    activeTab,
    kpiFilter,
  }), [activeTab, kpiFilter, searchTerm]);

  const setDesktopFilters = useCallback((updater) => {
    const next = typeof updater === 'function' ? updater(desktopFilters) : updater;
    if (next.search !== searchTerm) setSearchTerm(next.search || '');
    if (next.family !== activeTab) setActiveTab(next.family || 'all');
    if (next.kpiFilter !== kpiFilter) setKpiFilter(next.kpiFilter || 'all');
  }, [activeTab, desktopFilters, kpiFilter, searchTerm]);

  const handleSort = useCallback((key) => {
    setSortConfig((previous) => ({
      key,
      direction: previous.key === key && previous.direction === 'desc' ? 'asc' : 'desc',
    }));
  }, []);

  const pricingRouteContext = useMemo(() => buildPricingRouteContext({
    pricing,
    focusedPrice,
    summary: pricingSummary,
    totalCount: pricingTotalCount,
    activeTab,
    kpiFilter,
    searchTerm,
    loading,
    loadError,
    projection: pricingProjection,
    canCreate: canSelectPricing,
  }), [
    activeTab,
    canSelectPricing,
    focusedPrice,
    kpiFilter,
    loadError,
    loading,
    pricing,
    pricingProjection,
    pricingSummary,
    pricingTotalCount,
    searchTerm,
  ]);

  return {
    actionNotice,
    activeTab,
    analyticsModalOpen,
    canSelectPricing,
    desktopFilters,
    fetchPricing,
    filteredPricing,
    focusedPrice,
    handleMobileLoadMore,
    handleOpenPricingStats,
    handleSort,
    initialLoading,
    isFetching,
    kpiFilter,
    loadError,
    loading,
    mobileIsFetching,
    mobileLoadingMore,
    paginatedPricing,
    pagination,
    pricing,
    pricingAnalytics,
    pricingProjection,
    pricingRouteContext,
    pricingSummary,
    pricingTotalCount,
    roleKind,
    searchTerm,
    selection,
    setActiveTab,
    setAnalyticsModalOpen,
    setDesktopFilters,
    setFocused,
    setKpiFilter,
    setSearchTerm,
    showPricingCommandUnavailable,
    sortConfig,
  };
};
