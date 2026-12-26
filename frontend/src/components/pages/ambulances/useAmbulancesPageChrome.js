import { usePageFooter, usePageHeader, usePageShell } from '../../../contexts/LayoutContext';
export const useAmbulancesPageChrome = () => {
  usePageHeader('Ambulances');
  usePageFooter(null, 'status', false);
  usePageShell({ bleed: true, hideFab: true });
};
