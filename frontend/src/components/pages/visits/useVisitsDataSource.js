import React, { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../../../lib/supabase';
import { isQueryAbortError } from '../../../services/queryAbort';
import { getVisitQueryScopeKey } from '../../../services/visits/pageProjection';
import { getScheduledVisitsPageData, getVisitsPageData } from '../../../services/visitsService';
import { handleApiError } from '../../../utils/errorHandler';
import { readCombinedVisitPage } from '../../../services/visits/combinedPage';
import { CLINICIAN_IDENTITY_UNLINKED } from '../../../services/visits/scheduledQueries';
import { getDefaultVisitKpi } from './visitPageModel';

const VISIT_REALTIME_REFRESH_DEBOUNCE_MS = 250;
const EMPTY_VISITS = Object.freeze([]);

export const useVisitsDataSource = ({ filters, kpiFilter, pagination, sortConfig, viewMode = 'all', compact = false }) => {
  const [visits, setVisits] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isFetching, setIsFetching] = useState(false);
  const [visitPageStats, setVisitPageStats] = useState(null);
  const [visitPageError, setVisitPageError] = useState(null);
  const [errorSource, setErrorSource] = useState(null);
  const [visitPageSnapshot, setVisitPageSnapshot] = useState(null);
  const [focusedVisitId, setFocusedVisitId] = useState(null);
  const isMountedRef = useRef(false);
  const fetchRequestRef = useRef(0);
  const fetchAbortControllerRef = useRef(null);
  const hasLoadedRef = useRef(false);
  const { paginationRange, setTotalCount } = pagination;
  const range = React.useMemo(() => compact ? { start: 0, end: paginationRange.end } : paginationRange, [compact, paginationRange]);
  const sourceLoaded = visitPageSnapshot?.viewMode === viewMode;
  const scopedError = errorSource === viewMode ? visitPageError : null;
  const sourcePending = !sourceLoaded && !scopedError;
  const selectedKpiFilter = React.useMemo(
    () => kpiFilter || (viewMode==='combined'?'all':getDefaultVisitKpi(sourceLoaded ? visitPageStats : null)),
    [kpiFilter, visitPageStats, sourceLoaded, viewMode],
  );
  const queryScopeKey = React.useMemo(() => getVisitQueryScopeKey({
    filters,
    kpiFilter: selectedKpiFilter,
    sortConfig,
    viewMode,
  }), [filters, selectedKpiFilter, sortConfig, viewMode]);
  const focusedVisit = React.useMemo(() => (
    visits.find((visit) => visit.id === focusedVisitId) || visits[0] || null
  ), [visits, focusedVisitId]);

  useEffect(() => {
    isMountedRef.current = true;

    return () => {
      isMountedRef.current = false;
      fetchRequestRef.current += 1;
      fetchAbortControllerRef.current?.abort();
      fetchAbortControllerRef.current = null;
    };
  }, []);

  const fetchVisits = useCallback(async () => {
    const requestId = fetchRequestRef.current + 1;
    fetchRequestRef.current = requestId;
    fetchAbortControllerRef.current?.abort();
    const requestController = new AbortController();
    fetchAbortControllerRef.current = requestController;

    try {
      if (isMountedRef.current) {
        if (!hasLoadedRef.current) setLoading(true);
        setIsFetching(true);
        setVisitPageError(null);
      }

      const readOptions = {
        filters,
        kpiFilter: selectedKpiFilter,
        range,
        ...(compact && viewMode === 'scheduled' ? { compact: true } : {}),
        sortConfig,
        quiet: true,
        abortSignal: requestController.signal,
      };
      const pageData = viewMode==='combined' ? await readCombinedVisitPage({readHistory:getVisitsPageData,readAppointments:getScheduledVisitsPageData,options:readOptions,compact}) : await (viewMode === 'scheduled' ? getScheduledVisitsPageData : getVisitsPageData)(readOptions);

      if (!isMountedRef.current || fetchRequestRef.current !== requestId) return;

      const nextVisits = pageData.visits || [];
      const totalCount = Number.isFinite(pageData.count) ? pageData.count : 0;
      setTotalCount(totalCount);
      setVisitPageStats(pageData.stats || null);
      setVisits(nextVisits);
      setVisitPageSnapshot({
        end: range.start + Math.max(nextVisits.length - 1, 0),
        requestId,
        scopeKey: queryScopeKey,
        start: range.start,
        totalCount,
        viewMode,
      });
      setVisitPageError(null);
    } catch (error) {
      if (isQueryAbortError(error)) return;
      if (!isMountedRef.current || fetchRequestRef.current !== requestId) return;

      setErrorSource(viewMode);
      const noClinicianIdentity = error?.message === CLINICIAN_IDENTITY_UNLINKED;
      if (noClinicianIdentity) {
        setVisitPageError('No clinician identity is linked to this account. Ask your administrator to link it.');
      } else setVisitPageError(viewMode === 'scheduled'
        ? 'Scheduled visits could not load. Try again.'
        : 'Visits could not load. Try again.');
      if (!noClinicianIdentity) handleApiError(error, 'fetch');
    } finally {
      if (fetchAbortControllerRef.current === requestController) {
        fetchAbortControllerRef.current = null;
      }
      if (isMountedRef.current && fetchRequestRef.current === requestId) {
        hasLoadedRef.current = true;
        setLoading(false);
        setIsFetching(false);
      }
    }
  }, [filters, selectedKpiFilter, range, compact, queryScopeKey, setTotalCount, sortConfig, viewMode]);

  useEffect(() => {
    fetchVisits();
  }, [fetchVisits, pagination.currentPage]);

  useEffect(() => {
    if (!visits.length) {
      if (focusedVisitId !== null) setFocusedVisitId(null);
      return;
    }

    if (!visits.some((visit) => visit.id === focusedVisitId)) {
      setFocusedVisitId(visits[0].id);
    }
  }, [visits, focusedVisitId]);

  useEffect(() => {
    let active = true;
    let refreshTimer = null;
    const scheduleProjectionRefresh = () => {
      if (!active || !isMountedRef.current) return;
      if (refreshTimer) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        if (active && isMountedRef.current) fetchVisits();
      }, VISIT_REALTIME_REFRESH_DEBOUNCE_MS);
    };
    const channel = supabase
      .channel('visits_page_projection')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'visits',
        },
        scheduleProjectionRefresh,
      )
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'emergency_requests',
        },
        scheduleProjectionRefresh,
      )
      .subscribe();

    return () => {
      active = false;
      if (refreshTimer) window.clearTimeout(refreshTimer);
      supabase.removeChannel(channel);
    };
  }, [fetchVisits]);

  return {
    fetchVisits,
    focusedVisit: sourceLoaded ? focusedVisit : null,
    focusedVisitId: sourceLoaded ? focusedVisitId : null,
    isFetching: isFetching || sourcePending,
    loading: loading || sourcePending,
    selectedKpiFilter,
    setFocusedVisitId,
    visitPageError: scopedError,
    visitPageSnapshot: sourceLoaded ? visitPageSnapshot : null,
    visitPageStats: sourceLoaded ? visitPageStats : null,
    visits: sourceLoaded ? visits : EMPTY_VISITS,
  };
};
