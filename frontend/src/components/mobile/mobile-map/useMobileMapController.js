import { useMemo, useState } from 'react';
import { getStandardizedPatient } from '../../../utils/patientUtils';
import { getMobileMapKpis } from './mobileMapPresentation';

export const useMobileMapController = ({
  allMarkers,
  mapData,
  refresh,
  setFilter,
}) => {
  const { selectedMarker, loading, error } = mapData;
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [mapNotice, setMapNotice] = useState('');

  const mapKPIs = useMemo(
    () => getMobileMapKpis(mapData),
    [mapData]
  );
  const patientData = selectedMarker?.type === 'emergency'
    ? getStandardizedPatient(selectedMarker.data)
    : null;
  const hasMapPoints = allMarkers.length > 0;
  const showInitialLoading = loading && !hasMapPoints;
  const showRefreshState = (loading || isRefreshing) && hasMapPoints;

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

  return {
    error,
    refreshRequestMap: refresh,
    handleFilter,
    handleRefresh,
    hasMapPoints,
    isRefreshing,
    loading,
    mapKPIs,
    mapNotice,
    patientData,
    selectedMarker,
    showInitialLoading,
    showRefreshState,
  };
};
