import { useMemo } from 'react';
import { usePageFooter, usePageHeader, usePageShell } from '../../../contexts/LayoutContext';
import { getConsoleModuleRailItems } from '../../../config/consoleModuleRail';
import { useWayfindingNav } from '../../console/WorkspaceStage';

export const usePricingPageChrome = ({
  roleKind,
}) => {
  usePageHeader('Pricing');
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
