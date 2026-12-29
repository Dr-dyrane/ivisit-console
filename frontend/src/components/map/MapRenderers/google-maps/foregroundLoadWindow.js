// A backgrounded PWA must not exhaust its map startup budget while suspended.
export function startForegroundLoadWindow(onTimeout) {
  let timer;
  const start = () => {
    clearTimeout(timer);
    if (document.visibilityState === 'hidden') return;
    const compact = window.matchMedia?.('(max-width: 767px)')?.matches;
    timer = setTimeout(onTimeout, compact ? 20000 : 12000);
  };
  start();
  document.addEventListener('visibilitychange', start);
  return () => {
    clearTimeout(timer);
    document.removeEventListener('visibilitychange', start);
  };
}
