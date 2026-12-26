const closePanel = () => {
  window.dispatchEvent(new CustomEvent('closeMobileMenu'));
  window.dispatchEvent(new CustomEvent('closeContextPanel'));
};

// Close the chooser before its destination takes the modal chrome lock. Radix
// leaves its exiting dialog mounted through the transition; opening a workflow
// while that lock is live can leave a visible header permanently aria-hidden.
const pendingHandoffs = new WeakSet();
export const afterPanelClose = (chooser, action) => {
  if (!chooser?.isConnected || typeof MutationObserver !== 'function') {
    closePanel();
    action();
    return;
  }
  if (pendingHandoffs.has(chooser)) return;
  pendingHandoffs.add(chooser);
  const href = window.location.href;
  let timeout;
  const observer = new MutationObserver(() => {
    if (chooser.isConnected) return;
    observer.disconnect();
    window.clearTimeout(timeout);
    // The DOM removal and the dialog's passive cleanup must both settle
    // before the new surface snapshots chrome visibility.
    window.requestAnimationFrame(() => {
      if (window.location.href === href) action();
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
  // Never dispatch a stale command if its chooser failed to dismiss.
  timeout = window.setTimeout(() => {
    observer.disconnect();
    pendingHandoffs.delete(chooser);
  }, 2500);
  closePanel();
};
