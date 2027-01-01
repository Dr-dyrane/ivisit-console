import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getVerificationQueue,
  subscribeToVerificationQueue,
  verifyProvider,
} from '../../../services/verificationService';
import {
  getOrgVerificationQueue,
  getPrivateVerificationDocumentUrl,
  reviewFacilityClaim,
  reviewOnboardingOrganization,
  reviewOrganizationEvidence,
  subscribeToOrgVerificationQueue,
  verifyOrganization,
} from '../../../services/orgVerificationService';
import { usePagination } from '../../../hooks/usePagination';
import {fetchApprovalPrefix} from './approvalPrefix';
import { toast } from 'sonner';
import { handleApiError } from '../../../utils/errorHandler';
import {
  DEFAULT_FACILITY_STATS,
  DEFAULT_PROVIDER_STATS,
  executeVerificationBulkAction,
  getFacilityReviewGates,
  isTransientVerificationRefreshError,
  normalizeActiveStats,
  sortVerificationItems,
  toVerificationServiceStatus,
} from './verificationQueueModel';

const EMPTY_APPROVAL_ROWS=Object.freeze([]);

export const useVerificationQueueController = ({
  canReview,
  canApprove,
  initialQueueType = 'providers',
  providerTypeFilter = null,
  organizationId = null,
  onProviderVerified,
}) => {
  const [providers, setProviders] = useState([]);
  const [organizations, setOrganizations] = useState([]);
  const [stats, setStats] = useState(() => ({ ...DEFAULT_PROVIDER_STATS }));
  const [orgStats, setOrgStats] = useState(() => ({ ...DEFAULT_FACILITY_STATS }));
  const [loading, setLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [actionLoading, setActionLoading] = useState(false);
  const [filters, setFilters] = useState({ search: '', status: 'pending' });
  const [sortConfig, setSortConfig] = useState({ key: 'created_at', direction: 'desc' });
  const [queueType, setQueueTypeState] = useState(initialQueueType);
  const scopeKey=JSON.stringify([queueType,filters.search,filters.status,filters.created_at,sortConfig.direction,providerTypeFilter,canApprove,canReview,organizationId]);
  const activeScopeRef=useRef(scopeKey);activeScopeRef.current=scopeKey;
  const [resultScope,setResultScope]=useState(null);
  const setQueueType = useCallback((type) => {
    if (type === 'providers' && !canApprove) return;
    setQueueTypeState(type);
  }, [canApprove]);

  const providerRequestSeqRef = useRef(0);
  const facilityRequestSeqRef = useRef(0);
  const loadedQueuesRef = useRef({ providers: false, organizations: false });
  const pagination = usePagination(12,{accumulates:true});
  const {
    currentPage,
    itemsPerPage,
    setTotalCount,
  } = pagination;

  const activeItems = resultScope===scopeKey?(queueType === 'providers' ? providers : organizations):EMPTY_APPROVAL_ROWS;
  const activeStats = useMemo(
    () => normalizeActiveStats(queueType, stats, orgStats),
    [queueType, stats, orgStats],
  );
  const sortedItems = useMemo(
    () => sortVerificationItems(activeItems, sortConfig.direction),
    [activeItems, sortConfig.direction],
  );

  useEffect(() => {
    if (!canReview) {
      setProviders([]);
      setOrganizations([]);
      setLoading(false);
    }
  }, [canReview]);

  const fetchVerificationData = useCallback(async () => {
    if (activeScopeRef.current!==scopeKey) return;
    if (!canReview || !canApprove) {
      setLoading(false);
      return;
    }

    const requestSeq = providerRequestSeqRef.current + 1;
    providerRequestSeqRef.current = requestSeq;
    if (!loadedQueuesRef.current.providers) setLoading(true);
    setIsFetching(true);

    try {
      const result = await fetchApprovalPrefix(getVerificationQueue,{
        ...(organizationId?{organizationId}:{}),
        status: filters.status,
        search: filters.search,
        created_at: filters.created_at,
        providerType: providerTypeFilter || undefined,
        orderDirection:sortConfig.direction,
        quiet: true,
      },currentPage,itemsPerPage);

      if (requestSeq !== providerRequestSeqRef.current || activeScopeRef.current!==scopeKey) return;
      setProviders(result.data);setResultScope(scopeKey);
      setStats(result.stats);
      setLoadError(null);
      loadedQueuesRef.current.providers = true;
      setTotalCount(result.pagination.total);
    } catch (error) {
      if (requestSeq !== providerRequestSeqRef.current || activeScopeRef.current!==scopeKey || isTransientVerificationRefreshError(error)) return;
      setStats({ pending: null, approved: null, rejected: 0, total: null });
      setLoadError('Check your connection and try again.');
      handleApiError(error, 'fetch');
    } finally {
      if (requestSeq === providerRequestSeqRef.current && activeScopeRef.current===scopeKey) {
        setLoading(false);
        setIsFetching(false);
      }
    }
  }, [
    canReview,
    canApprove,
    filters.search,
    filters.created_at,
    filters.status,
    currentPage,
    itemsPerPage,
    setTotalCount,
    providerTypeFilter,sortConfig.direction,scopeKey,organizationId,
  ]);

  const fetchOrgVerificationData = useCallback(async () => {
    if (activeScopeRef.current!==scopeKey) return;
    if (!canReview) {
      setLoading(false);
      return;
    }

    const requestSeq = facilityRequestSeqRef.current + 1;
    facilityRequestSeqRef.current = requestSeq;
    if (!loadedQueuesRef.current.organizations) setLoading(true);
    setIsFetching(true);

    try {
      const result = await fetchApprovalPrefix(getOrgVerificationQueue,{
        ...(organizationId?{organizationId}:{}),
        status: toVerificationServiceStatus('organizations', filters.status),
        search: filters.search,
        created_at: filters.created_at,
        orderDirection:sortConfig.direction,
        quiet:true,
      },currentPage,itemsPerPage);

      if (requestSeq !== facilityRequestSeqRef.current || activeScopeRef.current!==scopeKey) return;
      setOrganizations(result.data);setResultScope(scopeKey);
      setOrgStats(result.stats);
      setLoadError(null);
      loadedQueuesRef.current.organizations = true;
      setTotalCount(result.pagination.total);
    } catch (error) {
      if (requestSeq !== facilityRequestSeqRef.current || activeScopeRef.current!==scopeKey || isTransientVerificationRefreshError(error)) return;
      setOrgStats({ pending: null, verified: null, rejected: null, total: null });
      setLoadError('Check your connection and try again.');
      handleApiError(error, 'fetch');
    } finally {
      if (requestSeq === facilityRequestSeqRef.current && activeScopeRef.current===scopeKey) {
        setLoading(false);
        setIsFetching(false);
      }
    }
  }, [
    canReview,
    filters.search,
    filters.created_at,
    filters.status,
    currentPage,
    itemsPerPage,
    setTotalCount,sortConfig.direction,scopeKey,organizationId,
  ]);

  const refetchActive = useCallback(
    () => (queueType === 'providers' ? fetchVerificationData() : fetchOrgVerificationData()),
    [queueType, fetchVerificationData, fetchOrgVerificationData],
  );

  useEffect(() => {
    if (queueType === 'providers') fetchVerificationData();
    else fetchOrgVerificationData();

    let unsubscribeProviders;
    let unsubscribeOrganizations;

    if (canReview && queueType === 'providers') {
      unsubscribeProviders = subscribeToVerificationQueue(fetchVerificationData);
    }
    if (canReview && queueType === 'organizations') {
      unsubscribeOrganizations = subscribeToOrgVerificationQueue(fetchOrgVerificationData);
    }

    return () => {
      providerRequestSeqRef.current++;facilityRequestSeqRef.current++;
      unsubscribeProviders?.();
      unsubscribeOrganizations?.();
    };
  }, [canReview, queueType, fetchVerificationData, fetchOrgVerificationData]);

  const handleApplyFilters = useCallback((newFilters) => {
    setFilters(newFilters);
    pagination.resetPagination();
  }, [pagination]);

  const setStatusFilter = useCallback((status) => {
    setFilters((current) => ({ ...current, status: status || 'all' }));
    pagination.resetPagination();
  }, [pagination]);

  const setSearchFilter = useCallback((search) => {
    setFilters((current) => ({ ...current, search }));
    pagination.resetPagination();
  }, [pagination]);

  const handleSort = useCallback((key) => {
    setSortConfig((current) => ({
      key,
      direction: current.key === key && current.direction === 'asc' ? 'desc' : 'asc',
    }));
    pagination.resetPagination();
  }, [pagination.resetPagination]);

  const handleVerify = useCallback(async (providerId, approved) => {
    if (!canApprove) {
      toast.error('Only platform admins can approve applications.');
      return false;
    }

    setActionLoading(true);
    try {
      await verifyProvider(providerId, approved);
      toast.success('Provider approved');
      onProviderVerified?.();
      await fetchVerificationData();
      return true;
    } catch (error) {
      handleApiError(error, 'update');
      return false;
    } finally {
      setActionLoading(false);
    }
  }, [canApprove, fetchVerificationData, onProviderVerified]);

  // Returns a boolean like handleVerify so shared callers (the record modal's
  // runVerificationAction) can gate success effects on the result. The write
  // itself is unchanged: verifyOrganization -> hospitals.verification_status.
  const handleVerifyOrg = useCallback(async (hospitalId, approved) => {
    if (!canApprove) {
      toast.error('Only platform admins can approve applications.');
      return false;
    }

    const facility = organizations.find((item) => item.id === hospitalId);
    if (approved && facility?.management_activation_pending === true && !getFacilityReviewGates(facility).canApproveFacility) {
      toast.error('Accept the facility evidence before approval.');
      return false;
    }
    setActionLoading(true);
    try {
      const confirmed = await verifyOrganization(hospitalId, approved);
      if (confirmed?.id !== hospitalId || confirmed.verified !== approved || confirmed.verification_status !== (approved ? 'verified' : 'rejected')) {
        toast.error('We couldn’t confirm this decision. Refresh to check before trying again.');
        await fetchOrgVerificationData();
        return false;
      }
      toast.success(approved ? 'Facility approved' : 'Facility rejected');
      fetchOrgVerificationData();
      return true;
    } catch (error) {
      handleApiError(error, 'update');
      return false;
    } finally {
      setActionLoading(false);
    }
  }, [canApprove, fetchOrgVerificationData, organizations]);

  const runOnboardingReviewCommand = useCallback(async (command, successMessage, refreshStale = false) => {
    if (!canApprove) {
      toast.error('Only platform admins can approve applications.');
      return false;
    }

    setActionLoading(true);
    try {
      await command();
      toast.success(successMessage);
      await fetchOrgVerificationData();
      return true;
    } catch (error) {
      const staleMessage = Object.entries({
        ORGANIZATION_REVIEW_REFRESH_REQUIRED: 'Organization review changed.',
        EVIDENCE_REVIEW_REFRESH_REQUIRED: 'Evidence review changed.',
        CLAIM_REVIEW_REFRESH_REQUIRED: 'Ownership claim changed.',
      }).find(([code]) => String(error?.message || '').includes(code))?.[1];
      if (refreshStale && staleMessage) {
        toast.error(staleMessage + ' Reopen the application and review the latest status.');
        await fetchOrgVerificationData();
      } else handleApiError(error, 'update');
      return false;
    } finally {
      setActionLoading(false);
    }
  }, [canApprove, fetchOrgVerificationData]);

  const handleViewEvidence = useCallback((documentId, facilityId) => {
    if (!canApprove) throw new Error('Only platform admins can view these documents.');
    return getPrivateVerificationDocumentUrl(documentId, facilityId);
  }, [canApprove]);
  const handleReviewEvidence = useCallback(
    (documentId, decision, note = '', reviewed = null) => runOnboardingReviewCommand(
      () => reviewOrganizationEvidence(documentId, decision, note, {document:reviewed}),
      decision === 'accept' ? 'Evidence accepted' : 'Evidence review updated',
      true,
    ),
    [runOnboardingReviewCommand],
  );

  const handleReviewClaim = useCallback(
    (claimId, decision, note = '', reviewed = null) => runOnboardingReviewCommand(
      () => reviewFacilityClaim(claimId, decision, note, reviewed),
      decision === 'approve' ? 'Facility ownership linked' : 'Facility claim updated',
      true,
    ),
    [runOnboardingReviewCommand],
  );

  const handleReviewOnboardingOrganization = useCallback(
    (organizationId, decision, note = '', reviewed = null) => runOnboardingReviewCommand(
      () => reviewOnboardingOrganization(organizationId, decision, note, reviewed),
      decision === 'approve' ? 'Organization approved' : 'Organization review updated',
      true,
    ),
    [runOnboardingReviewCommand],
  );

  const handleBulkAction = useCallback(async (ids, approved, clearSelection) => {
    if (!canApprove) {
      toast.error('Only platform admins can approve applications.');
      return;
    }
    if (!Array.isArray(ids) || ids.length === 0) return;

    if (queueType === 'organizations' && approved && organizations.some((item) =>
      ids.includes(item.id) && item.management_activation_pending === true && !getFacilityReviewGates(item).canApproveFacility
    )) {
      toast.error('Accept each facility’s documents before approving them.');
      return;
    }
    setActionLoading(true);
    const result = await executeVerificationBulkAction({
      ids,
      queueType,
      approved,
      verifyProviderCommand: verifyProvider,
      verifyOrganizationCommand: verifyOrganization,
    });

    clearSelection?.();
    await refetchActive();
    setActionLoading(false);

    if (result.failed > 0) {
      toast.error(`${result.failed} ${approved ? 'approval' : 'rejection'}${result.failed === 1 ? '' : 's'} failed`);
    } else {
      toast.success(`${result.total} ${result.total === 1 ? result.noun : result.plural} ${approved ? 'approved' : 'rejected'}`);
    }
  }, [canApprove, queueType, refetchActive, organizations]);

  const loadMore = useCallback(()=>{
    if(!canReview||loading||isFetching||resultScope!==scopeKey)return;
    if(loadError){void refetchActive();return;}
    if(pagination.hasNextPage)pagination.goToPage(currentPage+1);
  },[canReview,loading,isFetching,resultScope,scopeKey,loadError,refetchActive,pagination,currentPage]);
  const loadedPagination = {...pagination,accumulates:true,loadedCount:sortedItems.length,
    hasMore:resultScope===scopeKey && sortedItems.length<pagination.totalCount,
    loadingMore:isFetching&&!loading, retryMore:Boolean(loadError&&sortedItems.length),loadMore,scopeKey};
  return {
    providers,
    organizations,
    stats,
    orgStats,
    activeItems,
    activeStats,
    sortedItems,
    loading: loading || (isFetching && resultScope!==scopeKey),
    isFetching,
    loadError,
    actionLoading,
    filters,
    setFilters,
    sortConfig,
    queueType,
    setQueueType,
    pagination:loadedPagination,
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
    handleBulkAction,
  };
};
