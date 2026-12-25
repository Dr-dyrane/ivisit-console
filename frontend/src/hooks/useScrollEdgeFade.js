import { useLayoutEffect } from 'react';

// Feather only the edge with undisplayed content. A short list and a fully
// reached boundary remain completely opaque; the mask belongs to the whole
// scrollport rather than individual rows or cards.
export function getScrollEdgeFade(scrollTop, scrollHeight, clientHeight, limit = 16) {
  const hidden = Math.max(0, scrollHeight - clientHeight);
  const start = Math.min(hidden, Math.max(0, scrollTop));
  const end = hidden - start;
  return { start: start > 1 ? Math.min(limit, start) : 0, end: end > 1 ? Math.min(limit, end) : 0 };
}

export function useScrollEdgeFade(ref, enabled = true) {
  useLayoutEffect(() => {
    const port = ref.current;
    if (!enabled || !port) return undefined;
    const sync = () => {
      const { start, end } = getScrollEdgeFade(port.scrollTop, port.scrollHeight, port.clientHeight);
      port.style.setProperty('--scroll-edge-start-size', `${start}px`);
      port.style.setProperty('--scroll-edge-end-size', `${end}px`);
      port.toggleAttribute('data-scroll-edge-active', Boolean(start || end));
    };
    const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(sync) : null;
    const watchContent = () => {
      resize?.disconnect();
      resize?.observe(port);
      for (const child of port.children) resize?.observe(child);
      sync();
    };
    const mutation = typeof MutationObserver === 'function' ? new MutationObserver(watchContent) : null;
    mutation?.observe(port, { childList: true });
    port.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    watchContent();
    return () => {
      resize?.disconnect();
      mutation?.disconnect();
      port.removeEventListener('scroll', sync);
      window.removeEventListener('resize', sync);
    };
  }, [ref, enabled]);
}
