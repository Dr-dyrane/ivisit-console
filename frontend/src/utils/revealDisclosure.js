// Reveal only the nearest scrolling pane, only when newly opened content is
// clipped. Never pull the surrounding canvas, sibling pane, or focus along.
export function revealDisclosure(content) {
  if (!content?.isConnected) return;
  for (let port = content.parentElement; port; port = port.parentElement) {
    const style = getComputedStyle(port);
    if (!/^(auto|scroll|overlay)$/.test(style.overflowY) || port.scrollHeight <= port.clientHeight + 1) continue;
    const bounds = port.getBoundingClientRect();
    const target = content.getBoundingClientRect();
    const top = bounds.top + port.clientTop + (parseFloat(style.scrollPaddingTop) || 0) + 8;
    const bottom = bounds.top + port.clientTop + port.clientHeight - (parseFloat(style.scrollPaddingBottom) || 0) - 8;
    // A long disclosure starts at its first row instead of jumping to its end.
    const delta = target.height > bottom - top
      ? Math.max(0, target.top - top)
      : Math.max(0, target.bottom - bottom);
    if (delta > 1) {
      const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
      port.scrollBy({top:Math.ceil(delta),behavior:reduce?'instant':'smooth'});
    }
    return;
  }
}

export function revealOnDetailsOpen(event) {
  const details = event.currentTarget;
  if (!details.open) return;
  requestAnimationFrame(() => {
    if (details.open) revealDisclosure(details.querySelector('[data-disclosure-content]'));
  });
}
