// ModalShell/FilterSheet use aria-modal; Radix dialogs advertise open state.
// A portaled sheet can cover a hero without making its ancestors inert.
const blockingDialogs = '[role="dialog"][aria-modal="true"], [role="alertdialog"][aria-modal="true"], [role="dialog"][data-state="open"], [role="alertdialog"][data-state="open"], dialog[open]';
const hiddenAncestor = '[hidden], [inert], [aria-hidden="true"], [role="dialog"][data-state="closed"], [role="alertdialog"][data-state="closed"]';

function isVisible(dialog) {
  if (dialog.closest(hiddenAncestor)) return false;
  const {display, visibility} = dialog.ownerDocument.defaultView.getComputedStyle(dialog);
  return display !== 'none' && visibility !== 'hidden';
}

// Console sheets use portals with a shared stacking level. Honor the outer
// portal's explicit stacking level first, then the later dialog in tree order.
function portalLevel(node) {
  let level = 0;
  for (let current = node; current && current !== node.ownerDocument.body; current = current.parentElement) {
    const z = Number.parseInt(node.ownerDocument.defaultView.getComputedStyle(current).zIndex, 10);
    if (Number.isFinite(z)) level = z;
  }
  return level;
}

export function isIviPresenceObscured(node) {
  if (!node || node.closest(hiddenAncestor) || node.ownerDocument.visibilityState === 'hidden') return true;
  const dialogs = [...node.ownerDocument.querySelectorAll(blockingDialogs)].filter(isVisible);
  let top = null, topLevel = -Infinity;
  for (const dialog of dialogs) {
    const level = portalLevel(dialog);
    if (level >= topLevel) { top = dialog; topLevel = level; }
  }
  return Boolean(top && !top.contains(node));
}
