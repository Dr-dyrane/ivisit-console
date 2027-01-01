import { useCallback, useEffect, useMemo, useRef } from 'react';
import { toast } from 'sonner';
import { supabase } from '../../../lib/supabase';
import { buildStaffPanelContext } from './staffPageModel';
import { getDoctor } from '../../../services/doctorsService';

export const useDoctorsRouteBridge = ({
  staffRows,
  stats,
  focusedStaff,
  loading,
  count,
  canManageStaff,
  fetchDoctors,
  handleView,
  locationSearch,
  actorScopeKey,
  handleCreate,
  handleOpenFilters,
  handleOpenAnalytics,
  handleSchedule,
  canManageSchedules, organizationId,
}) => {
  const lastInsertToastAtRef = useRef(0);

  useEffect(() => {
    let active = true;
    const channel = supabase
      .channel('doctors_page_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'doctors' }, () => {
        if (active) fetchDoctors();
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'doctors' }, (payload) => {
        if (!active || payload?.eventType !== 'INSERT' || organizationId) return;
        const now = Date.now();
        if (now - lastInsertToastAtRef.current < 10000) return;
        lastInsertToastAtRef.current = now;
        toast('Doctor added', payload?.new?.name ? { description: payload.new.name } : undefined);
      })
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [fetchDoctors,organizationId]);

  // Search can return a record outside the currently rendered page. Resolve the
  // exact link through the existing scoped receiver, not an unscoped fallback.
  const viewRef = useRef(handleView);
  viewRef.current = handleView;
  useEffect(() => {
    const id = new URLSearchParams(locationSearch).get('id');
    if (!id || !canManageStaff || organizationId) return undefined;
    const controller = new AbortController();
    let active = true;
    getDoctor(id, {directoryScope:true, abortSignal:controller.signal})
      .then(doctor => {
        if (!active) return;
        if (doctor) viewRef.current(doctor);
        else toast.error('Staff record is unavailable.');
      })
      .catch(() => { if (active) toast.error('Staff record is unavailable.'); });
    return () => { active = false; controller.abort(); };
  }, [locationSearch, actorScopeKey, canManageStaff,organizationId]);

  useEffect(() => {
    const openVisible = event => {
      if(loading)return;
      const id = event.detail?.id;
      const staff = staffRows.find(row=>row.id === id);
      if(staff) handleView(staff);
    };
    window.addEventListener('openVisibleStaffRecord',openVisible);
    return ()=>window.removeEventListener('openVisibleStaffRecord',openVisible);
  },[staffRows,loading,handleView]);

  useEffect(() => {
    window.addEventListener('openDoctorModal', handleCreate);
    window.addEventListener('openFilters', handleOpenFilters);
    window.addEventListener('openAnalyticsModal', handleOpenAnalytics);
    window.addEventListener('openStaffSchedules', handleSchedule);

    return () => {
      window.removeEventListener('openDoctorModal', handleCreate);
      window.removeEventListener('openFilters', handleOpenFilters);
      window.removeEventListener('openAnalyticsModal', handleOpenAnalytics);
      window.removeEventListener('openStaffSchedules', handleSchedule);
    };
  }, [handleCreate, handleOpenAnalytics, handleOpenFilters, handleSchedule]);

  const staffPanelContext = useMemo(() => ({
    ...buildStaffPanelContext({
      stats,
      staffRows,
      focusedStaff,
      loading,
      count,
      canManage: canManageStaff,
    }),
    canManageSchedules: canManageSchedules === true,
  }), [canManageSchedules, canManageStaff, count, focusedStaff, loading, staffRows, stats]);

  const publishStaffRouteContext = useCallback(() => {
    if (typeof window === 'undefined') return;
    window.dispatchEvent(new CustomEvent('doctorsRouteContextUpdated', { detail: staffPanelContext }));
  }, [staffPanelContext]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    publishStaffRouteContext();
    window.addEventListener('requestDoctorsRouteContext', publishStaffRouteContext);
    return () => window.removeEventListener('requestDoctorsRouteContext', publishStaffRouteContext);
  }, [publishStaffRouteContext]);
};
