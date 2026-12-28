// View-only decomposition of existing, role-scoped display values. Do not invent
// a count for clear, unknown, or unavailable results.
export function splitTodayCount(value) {
  const source = String(value ?? '');
  const match = source.match(/^(\d+)(?:\s+(.+))?$/);
  return match ? { count: match[1], label: match[2] || '' } : { count: null, label: source };
}

export const TODAY_SIGNAL_INK = {
  danger: 'text-destructive',
  warning: 'text-amber-700 dark:text-amber-300',
  primary: 'text-sky-700 dark:text-sky-300',
  active: 'text-cyan-700 dark:text-cyan-300',
  success: 'text-emerald-700 dark:text-emerald-300',
  muted: 'text-muted-foreground',
};
