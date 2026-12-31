import { usePageFooter, usePageHeader, usePageShell } from '../../../contexts/LayoutContext';

// Details belongs to the shared Stats hero at every breakpoint, not a second navbar CTA.
export const useAnalyticsPageChrome = () => {
  usePageHeader('Statistics', null);
  usePageFooter(null, 'status', false);
  usePageShell({ bleed: true, hideFab: true });
};
