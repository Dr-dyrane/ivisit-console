import { usePageFooter, usePageHeader, usePageShell } from '../../../contexts/LayoutContext';

export const useSettingsPageChrome = () => {
  usePageHeader('Settings', null);
  usePageFooter(null, 'status', false);
  usePageShell({ bleed: true, hideFab: true });
};
