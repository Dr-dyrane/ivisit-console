import { useEffect } from 'react';

export const usePricingRouteBridge = ({
  pricingRouteContext,
  showPricingCommandUnavailable,
  openFacilityPricing,
  handleOpenPricingStats,
}) => {
  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const publishPricingRouteContext = () => window.dispatchEvent(new CustomEvent(
      'pricingRouteContextUpdated',
      { detail: pricingRouteContext },
    ));

    publishPricingRouteContext();
    window.addEventListener('requestPricingRouteContext', publishPricingRouteContext);
    return () => window.removeEventListener(
      'requestPricingRouteContext',
      publishPricingRouteContext,
    );
  }, [pricingRouteContext]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const handleOpenAdd = () => openFacilityPricing ? openFacilityPricing() : showPricingCommandUnavailable();
    window.addEventListener('openPricingModal', handleOpenAdd);
    window.addEventListener('openPricingAnalytics', handleOpenPricingStats);
    return () => {
      window.removeEventListener('openPricingModal', handleOpenAdd);
      window.removeEventListener('openPricingAnalytics', handleOpenPricingStats);
    };
  }, [handleOpenPricingStats, showPricingCommandUnavailable, openFacilityPricing]);
};
