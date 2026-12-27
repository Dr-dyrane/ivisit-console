import { resolveScopedRecordHandoff } from '../../../utils/scopedRecordHandoff';
import { useCallback, useEffect } from 'react';

export const useInsuranceRouteBridge = ({
  panelContext,
  scopedRows,
  ready,
  setFilterSheetOpen,
  setAnalyticsModalOpen,
  setSelectedPolicy,
  setModalMode,
}) => {
  useEffect(() => {
    const handleOpenFilters = () => {
      setFilterSheetOpen(true);
    };
    const handleOpenAnalytics = () => {
      setAnalyticsModalOpen(true);
    };
    const handleOpenFocusedRecord = (event) => {
      const policy = resolveScopedRecordHandoff(event.detail, scopedRows, ready);
      if (!policy) return;
      setSelectedPolicy(policy);
      setModalMode('view');
    };

    window.addEventListener('openInsuranceFilters', handleOpenFilters);
    window.addEventListener('openInsuranceAnalytics', handleOpenAnalytics);
    window.addEventListener('openFocusedInsuranceRecord', handleOpenFocusedRecord);

    return () => {
      window.removeEventListener('openInsuranceFilters', handleOpenFilters);
      window.removeEventListener('openInsuranceAnalytics', handleOpenAnalytics);
      window.removeEventListener('openFocusedInsuranceRecord', handleOpenFocusedRecord);
    };
  }, [
    ready, scopedRows,
    setAnalyticsModalOpen,
    setFilterSheetOpen,
    setModalMode,
    setSelectedPolicy,
  ]);

  const publishInsuranceRouteContext = useCallback(() => {
    if (typeof window === 'undefined') return;

    window.dispatchEvent(new CustomEvent('insuranceRouteContextUpdated', {
      detail: panelContext,
    }));
  }, [panelContext]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    publishInsuranceRouteContext();
    window.addEventListener('requestInsuranceRouteContext', publishInsuranceRouteContext);

    return () => {
      window.removeEventListener('requestInsuranceRouteContext', publishInsuranceRouteContext);
    };
  }, [publishInsuranceRouteContext]);
};
