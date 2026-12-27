// Visual grammar is semantic, not route-specific. Counts must be explicitly
// sourced from a complete authorized projection; missing is never zero.
export const ROW_SEMANTICS = Object.freeze({
  record: Object.freeze({hairline: false, forwardCaret: false, subtext: 'context', trailing: 'value'}),
  metric: Object.freeze({hairline: false, forwardCaret: false, subtext: 'basis', trailing: 'value'}),
  filter: Object.freeze({hairline: false, forwardCaret: false, subtext: 'optional', trailing: 'selection'}),
  navigation: Object.freeze({hairline: false, forwardCaret: false, subtext: 'optional', trailing: 'count'}),
  action: Object.freeze({hairline: false, forwardCaret: 'disclosure-only', subtext: 'optional', trailing: 'control-or-current-value'}),
  setting: Object.freeze({hairline: 'when-needed', forwardCaret: 'disclosure-only', subtext: 'optional', trailing: 'control-or-current-value'}),
  field: Object.freeze({hairline: 'when-needed', forwardCaret: 'disclosure-only', subtext: 'help-or-timestamp', trailing: 'editable-value'}),
});
export const exactRowCount = value => typeof value === 'number' && Number.isSafeInteger(value) && value >= 0 ? value : null;
export const ROW_COUNT_TTL_MS = 120000;
export function readNavigationCount(entry, now = Date.now()) {
  return entry && now - entry.observedAt >= 0 && now - entry.observedAt <= ROW_COUNT_TTL_MS ? exactRowCount(entry.value) : null;
}
// Compare only like-for-like periods, with explicit domain polarity. Never
// infer a positive operational outcome from a numerical increase.
export function metricTrend({current, previous, period, sameScope, polarity} = {}) {
  if (!sameScope || typeof period !== 'string' || !period.trim() ||
    ![current, previous].every(value => typeof value === 'number' && Number.isFinite(value))) return null;
  const delta = current - previous;
  const direction = delta > 0 ? 'up' : delta < 0 ? 'down' : 'flat';
  const tone = direction === 'flat' || !['higher','lower'].includes(polarity)
    ? 'muted' : ((direction === 'up') === (polarity === 'higher') ? 'success' : 'danger');
  return {direction, tone, delta, period: period.trim()};
}
