import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useLocation, useNavigate } from 'react-router-dom';
import { createMapRecordState } from '../../app/mapRecordReturn';
import { canReachRoute } from '../../config/mobileRouteActions';
import { isValidUUID } from '../../lib/utils';
import { useAuth } from '../../contexts/AuthContext';
import { getHospital, updateHospital } from '../../services/hospitalsService';
import { useHospitalsMutations, applyOptimisticUpsert } from '../../hooks/useHospitalsMutations';
import { MobileDetailSheet } from '../mobile/MobileDetailSheet';
import { MobileAmbulanceDetailSheet } from '../mobile/ambulances/MobileAmbulanceDetailSheet';
import { WorkflowHeaderScope } from '../mobile/canon/WorkflowSheetNavigation';
import { HospitalModal } from '../modals/HospitalModal';
import { isHospitalEditField } from '../modals/hospital/hospitalModalModel';
import { HospitalRecordWorkspace } from '../pages/hospitals/HospitalRecordWorkspace';
import { canActorEditHospital } from '../pages/hospitals/hospitalPageModel';
import { saveHospitalRecord } from '../pages/hospitals/saveHospitalRecord';
import { StandaloneFleetUnitSheet } from '../pages/ambulances/StandaloneFleetUnitSheet';

const noop = () => {};

function MapFacilityRecord({ row, actor, refresh, onLockChange, onOpenRequest, requireFresh = false }) {
  const navigate = useNavigate(), location = useLocation();
  const openReservation = actor.canOpenRequests && (id => {
    if (!isValidUUID(id) || onOpenRequest?.(id)) return;
    const to = '/emergencies?id=' + encodeURIComponent(id);
    navigate(to, {state:createMapRecordState(location,to,window.history.state?.idx)});
  });
  const [edit, setEdit] = useState(null), [saved, setSaved] = useState(null);
  const [busy, setBusy] = useState(false), [dismissLocked, setDismissLocked] = useState(false);
  const mayManage = canActorEditHospital(actor, row);
  const exact = useQuery({
    queryKey: ['hospitals', 'map-record', actor.id, actor.orgId, actor.admin, row.id],
    queryFn: ({ signal }) => getHospital(row.id, { abortSignal: signal, organizationId: actor.admin ? null : actor.orgId }),
    enabled: mayManage,
    staleTime: 0,
  });
  const fresh = exact.data?.id === row.id && exact.isFetchedAfterMount && !exact.error ? exact.data : null;
  const hospital = fresh && saved?.id === fresh.id && saved.updated_at >= fresh.updated_at ? saved : fresh || row;
  const canManage = Boolean(fresh && canActorEditHospital(actor, fresh));
  const mutation = useHospitalsMutations({ mutationFn: values => updateHospital(row.id, values), applyOptimistic: applyOptimisticUpsert });
  const locked = busy || dismissLocked || Boolean(edit);
  useEffect(() => {
    onLockChange?.(locked);
    return () => { onLockChange?.(false); };
  }, [onLockChange, locked]);
  const openEdit = (section, field) => {
    if (!canManage || locked || !['details','location','system'].includes(section) ||
      (section === 'system' && !actor.admin) || (field && !isHospitalEditField(section, field, actor.admin))) return;
    setEdit({ section, field });
  };
  const save = async values => {
    if (!canManage || !edit) throw new Error('Facility edit is unavailable in this scope');
    const updated = await saveHospitalRecord(hospital, values, mutation.mutateAsync, { quietReceipt: Boolean(edit.field) });
    setSaved(updated);
    void refresh?.();
    return true;
  };
  if (requireFresh && !fresh) return <section className="space-y-2 py-4 text-sm text-muted-foreground" aria-busy={exact.isFetching||undefined}>
    <p role="status">{exact.isFetching ? 'Verifying record…' : 'Record unavailable or no longer in scope.'}</p>
    {!exact.isFetching&&mayManage&&<button type="button" className="min-h-11 rounded-button px-3 font-medium" onClick={()=>void exact.refetch()}>Retry</button>}
  </section>;
  return <MobileDetailSheet isOpen hostScroll hostFlush workflowActive title={hospital.name || 'Hospital'}
    workflow={<>
      <div hidden={Boolean(edit)}><WorkflowHeaderScope hidden={Boolean(edit)}>
        <HospitalRecordWorkspace hospital={hospital} canManage={canManage} embedded
          onClose={noop} onEditFacility={openEdit} onRefresh={refresh} onOpenRequest={openReservation || undefined}
          onLockChange={setBusy} onDismissLockChange={setDismissLocked}/>
      </WorkflowHeaderScope></div>
      {edit && <HospitalModal inlineSheet isOpen hospital={hospital} mode="edit"
        initialEditStage={edit.section} initialField={edit.field} onClose={()=>setEdit(null)} onSave={save}/>}
    </>}/>;
}

export function MapSelectedDirectoryRecord({ type, row, refresh, onLockChange, onOpenRequest, requireFresh }) {
  const { user, profile, orgId, isAdmin, isOrgAdmin, loading, can } = useAuth();
  if (!row?.id || !user?.id || !profile?.role || loading) return null;
  const actor = { id: user.id, admin: Boolean(isAdmin?.()), orgAdmin: Boolean(isOrgAdmin?.()), orgId, canOpenRequests: canReachRoute(profile,'/emergencies',can) };
  const key = JSON.stringify([actor.id, profile.role, orgId, row.id]);
  if (type === 'hospital') return <div data-map-canonical-facility={row.id}>
    <MapFacilityRecord key={key} row={row} actor={actor} refresh={refresh} onLockChange={onLockChange} onOpenRequest={onOpenRequest} requireFresh={requireFresh}/>
  </div>;
  if (type !== 'ambulance') return null;
  return <div data-map-canonical-unit={row.id}>
    {actor.admin || actor.orgAdmin
      ? <MobileDetailSheet key={key} isOpen hostScroll hostFlush workflowActive title={row.call_sign || 'Fleet unit'}
        workflow={<StandaloneFleetUnitSheet ambulance={row} embedded refreshFleet={refresh} onLockChange={onLockChange}/>}/>
      : <MobileAmbulanceDetailSheet key={key} ambulance={row} hostScroll/>}
  </div>;
}
