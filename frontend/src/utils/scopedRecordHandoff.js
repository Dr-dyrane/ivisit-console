// UI events are navigation hints only, never trusted record payloads.
export const resolveScopedRecordHandoff = (detail, rows, ready) => {
  if (!ready || typeof detail?.id !== 'string' || !detail.id || !Array.isArray(rows)) return null;
  return rows.find(row => row?.id === detail.id) || null;
};
