import { useEffect, useMemo, useRef, useState } from 'react';
import { canonicalizeEmergencyStatus } from '../../../utils/emergencyStatus';
import { useFeedback } from '../../../hooks/useFeedback';
import { useEmergencyRequestQuery } from '../../../hooks/useEmergencyQuery';
import { useReadableLocation } from '../../../hooks/useReadableLocation';
import { fetchRequestVisitIdentity } from '../../../utils/visitContextUtils';
import { buildEmergencyRenderProjection } from '../../../utils/emergencyRequestMapper';
import { useStableList } from '../useStableList';
import { useLoadMoreControl } from '../useLoadMoreControl';
import { LOAD_MORE_ROOT_MARGIN } from '../canon/constants';
import {
  getMobileRequestKpiValue,
  getRequestStatusFollow,
  hasMobileRequestFilters,
  MOBILE_REQUEST_KPIS,
} from './mobileEmergencyModel';

const mergeEmergencyPage = (accumulated, incoming) => {
  const indexById = new Map(accumulated.map((request, index) => [request.id, index]));
  let next = accumulated;

  incoming.forEach((request) => {
    const index = indexById.get(request.id);
    if (index === undefined) {
      if (next === accumulated) next = [...accumulated];
      indexById.set(request.id, next.length);
      next.push(request);
      return;
    }
    if (next[index] !== request) {
      if (next === accumulated) next = [...accumulated];
      next[index] = request;
    }
  });

  return next;
};

export const useMobileEmergencyController = ({
  emergencies,
  loading,
  isPlaceholderData = false,
  statistics,
  filters,
  setFilters,
  filterSheetOpen,
  analyticsOpen,
  hasMore,
  onLoadMore,
  currentPage,
  kpiFilter,
  selectionEnabled,
  selectedIds,
  warmingUp,
  includeMine = false,
  scopeIntentRevision = 0,
  listPageScope = null,
  onFollowRequestStatus,
}) => {
  const observerTarget = useRef(null);
  const [activeRequestId, setActiveRequestId] = useState(null);
  const [inlineDispatch, setInlineDispatch] = useState(null);
  const dispatchLock = useRef(null);
  const activeIdRef = useRef(activeRequestId);
  activeIdRef.current = activeRequestId;
  useEffect(()=>{setInlineDispatch(previous=>previous?.id===activeRequestId ? previous : null);},[activeRequestId]);
  const { triggerFromEvent } = useFeedback();
  const selectedIdSet = useMemo(() => new Set(selectedIds || []), [selectedIds]);
  const selectionMode = selectionEnabled && selectedIdSet.size > 0;
  const accumulatorRef = useRef([]);
  if (!loading && !isPlaceholderData && Array.isArray(emergencies)) {
    if (currentPage <= 1) {
      accumulatorRef.current = emergencies;
    } else {
      accumulatorRef.current = mergeEmergencyPage(accumulatorRef.current, emergencies);
    }
  }
  const accumulatedActiveRequest = activeRequestId
    ? accumulatorRef.current.find((request) => request.id === activeRequestId) || null
    : null;
  // Preserve a genuinely selected row displaced by a live reorder on the
  // same server page. A deliberate filter/sort/page change releases it.
  const retainedSelection = useRef(null);
  const selectionScope = JSON.stringify([scopeIntentRevision, listPageScope]);
  if (retainedSelection.current?.id !== activeRequestId || retainedSelection.current?.scope !== selectionScope) {
    retainedSelection.current = null;
  }
  if (accumulatedActiveRequest) retainedSelection.current = { id: activeRequestId, scope: selectionScope };
  const retainedInScope = Boolean(retainedSelection.current);
  const activeRequestQuery = useEmergencyRequestQuery(activeRequestId);
  const serverActiveRequest = activeRequestQuery.request?.id === activeRequestId
    ? activeRequestQuery.request
    : null;
  const activeRequest = activeRequestQuery.isSuccess
    ? serverActiveRequest
    : accumulatedActiveRequest;
  const previousStatus = useRef(null);
  const [followed, setFollowed] = useState(null);
  useEffect(() => {
    // Readbacks and realtime use the existing scoped record query. A manual
    // scope/selection change establishes a fresh baseline, never auto-jumps.
    if (!activeRequestQuery.isSuccess || !serverActiveRequest) return;
    const prior = previousStatus.current;
    previousStatus.current = { record: serverActiveRequest, scopeIntentRevision };
    if (!prior || prior.scopeIntentRevision !== scopeIntentRevision || !onFollowRequestStatus) return;
    const follow = getRequestStatusFollow(prior.record, serverActiveRequest, kpiFilter, filters?.status);
    if (follow) {
      setFollowed({id:serverActiveRequest.id, scopeIntentRevision});
      onFollowRequestStatus(follow, serverActiveRequest);
    }
  }, [activeRequestQuery.isSuccess, serverActiveRequest, kpiFilter, filters?.status, scopeIntentRevision, onFollowRequestStatus]);
  const following = followed?.id === activeRequestId && followed?.scopeIntentRevision === scopeIntentRevision;
  // The selected record remains mounted while the real command and scoped
  // readback settle. Never move the lifecycle from an optimistic UI guess.
  const runInlineDispatch = async (request, command, kind = request?.service_type==='bed' ? 'accept' : 'offer') => {
    if (!request?.id || dispatchLock.current || typeof command !== 'function') return;
    const id=request.id;
    const isBed=request.service_type==='bed';
    dispatchLock.current=id;
    setInlineDispatch({id,phase:'pending',isBed,kind});
    let result;
    try {
      result=await command(request,{inlineFeedback:true});
    } catch(error) {
      result={success:false,message:error?.message || 'Request could not be confirmed.'};
    }
    let snapshot;
    try {
      const readback=await activeRequestQuery.refetch({throwOnError:true});
      snapshot=readback.data?.id===id ? readback.data : null;
    } catch { snapshot=null; }
    if(activeIdRef.current===id){
      const status=canonicalizeEmergencyStatus(snapshot?.status,null);
      const paid = ['paid','completed'].includes(snapshot?.payment_status);
      const reached = kind==='approve_accept' ? paid && ['accepted','arrived','completed'].includes(status)
        : kind==='approve_offer' ? paid && Boolean(snapshot?.current_responder_assignment_id) && ['in_progress','accepted','arrived','completed'].includes(status)
        : kind==='accept' ? ['accepted','arrived','completed'].includes(status)
        : kind==='offer' ? Boolean(snapshot?.current_responder_assignment_id) && status!=='cancelled'
        : kind==='approve' ? ['paid','completed'].includes(snapshot?.payment_status) && ['in_progress','accepted','arrived','completed'].includes(status)
        : kind==='decline' ? status==='payment_declined'
        : kind==='complete' ? status==='completed'
        : kind==='cancel' ? status==='cancelled' : false;
      if(result?.success && reached){
        setInlineDispatch({id,phase:'confirmed',isBed,kind});
      } else if(!snapshot || (result?.success && !reached)){
        setInlineDispatch({id,phase:'uncertain',isBed,kind,message:'The request could not be verified. Refresh before taking another action.'});
      } else if(reached){
        setInlineDispatch({id,phase:'notice',isBed,kind,message:'The request has changed. Review its current status.'});
      } else {
        setInlineDispatch({id,phase:'error',isBed,kind,message:result?.message || 'The action was not confirmed. Try again when ready.'});
      }
    }
    dispatchLock.current=null;
  };
  const refreshInlineDispatch=async()=>{
    try{
      const readback=await activeRequestQuery.refetch({throwOnError:true});
      if(readback.data?.id===activeRequestId)setInlineDispatch(null);
    }catch{/* Keep the uncertainty visible instead of enabling another write. */}
  };
  const [identityContext, setIdentityContext] = useState(null);
  // Only resolve a linked profile after the scoped request query authorizes this record.
  useEffect(() => {
    if (!activeRequestQuery.isSuccess || !serverActiveRequest?.user_id) return undefined;
    let current = true;
    fetchRequestVisitIdentity({ request: serverActiveRequest }).then(context => {
      if (current) setIdentityContext({ request: serverActiveRequest, identity: context.identity });
    }).catch(() => {
      if (current) setIdentityContext(null);
    });
    return () => { current = false; };
  }, [activeRequestQuery.isSuccess, serverActiveRequest]);
  const identityProjection = activeRequestQuery.isSuccess && identityContext?.request === serverActiveRequest
    ? identityContext.identity : null;
  const accumulatedRequests = accumulatorRef.current;
  const requestItems = useMemo(() => {
    if (!activeRequestId || !activeRequestQuery.isSuccess) return accumulatedRequests;
    const activeIndex = accumulatedRequests.findIndex((request) => request.id === activeRequestId);
    if (activeIndex < 0) return (following || retainedInScope) && serverActiveRequest ? [serverActiveRequest, ...accumulatedRequests] : accumulatedRequests;
    if (!serverActiveRequest) {
      return accumulatedRequests.filter((request) => request.id !== activeRequestId);
    }
    if (accumulatedRequests[activeIndex] === serverActiveRequest) return accumulatedRequests;
    const nextRequests = [...accumulatedRequests];
    nextRequests[activeIndex] = serverActiveRequest;
    return nextRequests;
  }, [
    accumulatedRequests,
    activeRequestId,
    activeRequestQuery.isSuccess,
    serverActiveRequest,
    following,
    retainedInScope,
  ]);

  useEffect(() => {
    if (activeRequestId && activeRequestQuery.isSuccess && !serverActiveRequest) {
      accumulatorRef.current = accumulatorRef.current.filter(
        (request) => request.id !== activeRequestId
      );
      setActiveRequestId(null);
    }
  }, [activeRequestId, activeRequestQuery.isSuccess, serverActiveRequest]);

  const { displayItems } = useStableList(requestItems, loading);
  const { armed, requestLoad, triggerLoad } = useLoadMoreControl({ hasMore, loading, onLoadMore });
  const showSkeleton = warmingUp || (isPlaceholderData && currentPage === 1) || (loading && displayItems.length === 0);
  const activeProjection=useMemo(()=>activeRequest ? buildEmergencyRenderProjection(activeRequest) : null,[activeRequest]);
  const activeLocationLabel=useReadableLocation(activeProjection?.locationDisplay);
  const activeDestinationLabel=useReadableLocation(activeProjection?.destinationDisplay);

  useEffect(() => {
    if (!hasMore) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) triggerLoad();
      },
      { threshold: 0.1, rootMargin: LOAD_MORE_ROOT_MARGIN }
    );
    if (observerTarget.current) observer.observe(observerTarget.current);
    return () => observer.disconnect();
  }, [hasMore, triggerLoad]);

  const kpis = useMemo(() => MOBILE_REQUEST_KPIS.filter((item) => includeMine || item.id !== 'mine').map((item) => ({
    ...item,
    value: getMobileRequestKpiValue({ id: item.id, statistics, emergencies }),
  })), [emergencies, statistics, includeMine]);
  const totalRequests = getMobileRequestKpiValue({
    id: kpiFilter || 'pending',
    statistics,
    emergencies,
  });
  const kpiEmptyCause = Boolean(kpiFilter && kpiFilter !== 'all')
    && !filters?.search
    && !hasMobileRequestFilters(filters);
  const kpiEmptyLabel = MOBILE_REQUEST_KPIS.find((item) => item.id === kpiFilter)?.label || 'selected';

  return {
    observerTarget,
    activeRequestId,
    activeRequest,
    inlineDispatch: inlineDispatch?.id===activeRequestId ? inlineDispatch : null,
    runInlineDispatch,
    refreshInlineDispatch,
    dismissInlineDispatch:()=>setInlineDispatch(null),
    identityProjection,
    setActiveRequestId,
    activeLocationLabel,
    activeDestinationLabel,
    triggerFromEvent,
    selectedIdSet,
    selectionMode,
    displayItems,
    requestItems,
    followedOutsidePageId: (following || retainedInScope) && serverActiveRequest && !accumulatedActiveRequest ? activeRequestId : null,
    armed,
    requestLoad,
    showSkeleton,
    kpis,
    totalRequests,
    kpiEmptyCause,
    kpiEmptyLabel,
  };
};
