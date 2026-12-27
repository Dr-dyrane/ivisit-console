import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useAuth } from '../../../contexts/AuthContext';
import {
  completeEmergency,
  dispatchEmergency,
} from '../../../services/emergencyResponseService';
import { getEmergencyActionState } from '../../../utils/emergencyActions';
import { getStandardizedPatient } from '../../../utils/patientUtils';
import { getMobileMapKpis } from './mobileMapPresentation';

export const useMobileMapController = ({
  allMarkers,
  mapData,
  refresh,
  setFilter,
  setSelectedMarker,
}) => {
  const { selectedMarker, loading, error } = mapData;
  const { canOperateDispatch } = useAuth();
  const canManageRequests = Boolean(canOperateDispatch?.());
  const [mapCommand, setMapCommand] = useState(null);
  const [confirmClose, setConfirmClose] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [mapNotice, setMapNotice] = useState('');

  const mapKPIs = useMemo(
    () => getMobileMapKpis(mapData),
    [mapData]
  );
  const patientData = selectedMarker?.type === 'emergency'
    ? getStandardizedPatient(selectedMarker.data)
    : null;
  const emergencyActionState = selectedMarker?.type === 'emergency'
    ? getEmergencyActionState(selectedMarker.data)
    : null;
  const canCompleteFromMap = Boolean(
    canManageRequests &&
    emergencyActionState?.canComplete &&
    emergencyActionState?.isBedFlow
  );
  const commandBusy = mapCommand !== null;
  const hasMapPoints = allMarkers.length > 0;
  const showInitialLoading = loading && !hasMapPoints;
  const showRefreshState = (loading || isRefreshing) && hasMapPoints;

  useEffect(() => {
    setMapCommand(null);
    setConfirmClose(false);
  }, [selectedMarker?.type, selectedMarker?.data?.id]);

  const runMapCommand = async (command, loadingCopy, successCopy, fallbackCopy, action) => {
    const toastId = `mobile-map-${command}`;
    setMapCommand(command);
    toast.loading(loadingCopy, { id: toastId });
    try {
      const result = await action();
      toast.success(typeof successCopy === 'function' ? successCopy(result) : successCopy, { id: toastId });
      try { await refresh?.(); }
      catch { toast.warning('Action confirmed; map refresh failed. Refresh before taking another action.'); }
    } catch (commandError) {
      toast.error(commandError?.message || fallbackCopy, { id: toastId });
    } finally {
      setMapCommand(null);
    }
  };

  const handleRefresh = async () => {
    if (isRefreshing || loading) return;
    setIsRefreshing(true);
    setMapNotice('Updating map data');
    try {
      await refresh?.();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleFilter = (item) => {
    setFilter?.(item.id);
    setMapNotice(`${item.label} request filter selected`);
  };

  const handleDispatch = async () => {
    if (!canManageRequests || !emergencyActionState?.canDispatch || commandBusy || !selectedMarker?.data?.id) return;
    await runMapCommand('send', 'Sending responder offer...', (result) => (
      result?.outcome === 'bed_accepted' ? 'Bed request accepted' : 'Responder offer sent'
    ), 'Could not send responder offer', async () => {
      const result = await dispatchEmergency(selectedMarker.data.id, selectedMarker.data);
      if (result?.outcome === 'offer_sent') toast.info('Awaiting responder acceptance');
      setSelectedMarker(null);
      return result;
    });
  };

  const handleComplete = async () => {
    if (commandBusy || !selectedMarker?.data?.id) return;
    if (!canCompleteFromMap) {
      toast.info('Assigned responders complete ambulance requests.');
      return;
    }
    if (!confirmClose) {
      setConfirmClose(true);
      toast.info('Confirm close to finish');
      return;
    }

    await runMapCommand('close', 'Closing request...', 'Request closed', 'Could not close request', async () => {
      await completeEmergency(selectedMarker.data.id, selectedMarker.data);
      setSelectedMarker(null);
    });
  };

  return {
    canCompleteFromMap,
    canManageRequests,
    commandBusy,
    confirmClose,
    emergencyActionState,
    error,
    handleComplete,
    handleDispatch,
    handleFilter,
    handleRefresh,
    hasMapPoints,
    isRefreshing,
    loading,
    mapCommand,
    mapKPIs,
    mapNotice,
    patientData,
    selectedMarker,
    showInitialLoading,
    showRefreshState,
  };
};
