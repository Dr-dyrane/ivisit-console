import { useEffect, useState } from 'react';

// Only explicitly chosen, currently visible records may cross presentations.
// Ordinary desktop focus does not open a phone dialog.
export function useCompactDetailHandoff({ records, compact, phone, blocked, rowAttribute, scope }) {
  const [selection, setSelection] = useState(null);
  const record = compact && !blocked && selection && selection.scope === scope
    ? records.find(row => row.id === selection.id) : null;

  useEffect(() => {
    if (selection && !record) setSelection(null);
  }, [record, selection]);

  const select = id => setSelection(id ? { id, scope } : null);
  const dismiss = () => {
    const id = record?.id;
    select(null);
    requestAnimationFrame(() => {
      if (document.activeElement !== document.body || document.querySelector('[role="dialog"]')) return;
      const row = [...document.querySelectorAll(`[${rowAttribute}][data-interactive-row]`)]
        .find(element => element.getAttribute(rowAttribute) === String(id));
      row?.focus({ preventScroll: true });
    });
  };
  return { id: record?.id, record: phone ? record : null, select, dismiss };
}
