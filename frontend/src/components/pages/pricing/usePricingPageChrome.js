import React, { useMemo } from 'react';
import { BarChart3 } from 'lucide-react';
import { usePageFooter, usePageHeader, usePageShell } from '../../../contexts/LayoutContext';
import { getConsoleModuleRailItems } from '../../../config/consoleModuleRail';
import { Button } from '../../ui/button';
import { useWayfindingNav } from '../../console/WorkspaceStage';

export const usePricingPageChrome = ({
  roleKind,
  compact,
  openFacilityPricing,
  analyticsModalOpen,
  handleOpenPricingStats,
}) => {
  const headerActions = useMemo(() => (
    <div className="flex items-center gap-2">
    {!compact&&openFacilityPricing&&<Button variant="navbar" onClick={()=>openFacilityPricing()}>Configure facility pricing</Button>}
    <Button variant="navbar"
      onClick={handleOpenPricingStats}
      data-state={analyticsModalOpen ? 'open' : 'idle'}
      aria-label="Pricing stats"
      aria-haspopup="dialog"
      aria-expanded={analyticsModalOpen}
      
    >
      <BarChart3 className="mr-2 h-4 w-4" />
      Pricing stats
    </Button>
    </div>
  ), [analyticsModalOpen, handleOpenPricingStats,compact,openFacilityPricing]);

  usePageHeader('Pricing', headerActions);
  usePageFooter(null, 'status', false);
  usePageShell({ bleed: true, hideFab: true });

  const moduleRailItems = useMemo(
    () => getConsoleModuleRailItems(roleKind),
    [roleKind],
  );
  const { routingPath, handleRailNavigate } = useWayfindingNav();

  return {
    handleRailNavigate,
    moduleRailItems,
    routingPath,
  };
};
