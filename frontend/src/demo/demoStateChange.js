// In-process invalidation only. No network, record payload, or synthetic Realtime
// traffic crosses into the live client. Subscribers re-read their scoped store.
const listeners = new Set();

export function notifyDemoStateChanged() {
  for (const listener of [...listeners]) listener();
}

export function subscribeDemoStateChanged(listener) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
