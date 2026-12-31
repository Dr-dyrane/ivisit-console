import { useLayoutEffect, useRef, useState } from 'react';
import { getTabletSplitMode } from '../../config/breakpoints';
import { useLayout } from '../../contexts/LayoutContext';
import { useNavigation } from '../../contexts/NavigationContext';

// Observe the actual size of one rem. Browser font preferences may change
// without a viewport resize or an application navigation.
const readRootSize = () => typeof window === 'undefined' ? 16
  : parseFloat(window.getComputedStyle(document.documentElement).fontSize) || 16;

const useDirectoryFontSize = enabled => {
  const [size, setSize] = useState(() => enabled ? readRootSize() : 16);
  useLayoutEffect(() => {
    if (!enabled) return;
    const sync = () => setSize(readRootSize());
    sync();
    if (typeof ResizeObserver !== 'function') {
      window.addEventListener('resize', sync);
      return () => window.removeEventListener('resize', sync);
    }
    const probe = document.createElement('span');
    probe.setAttribute('aria-hidden', 'true');
    probe.style.cssText = 'position:fixed;inset:0 auto auto 0;width:1rem;height:0;visibility:hidden;pointer-events:none';
    document.body.appendChild(probe);
    const observer = new ResizeObserver(sync);
    observer.observe(probe);
    return () => { observer.disconnect(); probe.remove(); };
  }, [enabled]);
  return size;
};

// Single width signal for the tablet master-detail decision: TabletPageShell
// and TabletCollectionPage both derive 'split' | 'stacked' from the SAME
// measured effective content width (viewport minus AppShell sidebar chrome),
// so the shell and the row-push controller can never disagree.
export const useTabletLayoutMode = ({ pairedDirectory = false } = {}) => {
  const { width, usesCompactNavigation } = useNavigation();
  const { sidebarWidth } = useLayout();
  const rootSize = useDirectoryFontSize(pairedDirectory);
  return getTabletSplitMode({ width, usesCompactNavigation, sidebarWidth, pairedDirectory, rootSize });
};

// When a focused pane disappears, move to the corresponding visible pane.
// Leave focus alone when editing, using another overlay or merely resizing.
export const usePaneFocus = (mode, directoryRef, openingRecord = false) => {
  const previous = useRef(openingRecord ? null : mode);
  useLayoutEffect(() => {
    const entering = previous.current === null && mode;
    const changed = previous.current !== mode;
    previous.current = mode;
    const directory = directoryRef.current;
    if (!changed || !mode || !directory) return;
    const detail = directory.parentElement?.querySelector('[data-tablet-detail-pane]');
    const active = document.activeElement;
    if (entering && detail && !detail.hidden) {
      // Wait for the phone overlay's portal and focus trap to unmount.
      const frame = requestAnimationFrame(() => {
        if (document.activeElement === document.body && !document.querySelector('[role="dialog"]')) {
          detail.querySelector('[data-sheet-collapse]:enabled, [data-sheet-close]:enabled')?.focus();
        }
      });
      return () => cancelAnimationFrame(frame);
    } else if (directory.hidden && directory.contains(active)) {
      detail?.querySelector('[data-sheet-close]:enabled, button:enabled')?.focus();
    } else if (detail?.hidden && detail.contains(active)) {
      directory.focus({ preventScroll: true });
    }
  }, [mode, directoryRef]);
};

export default useTabletLayoutMode;
