// Day-aware timestamp (console canon, donor: Requests): today -> time only,
// yesterday -> "Yesterday, time", this year -> "Mon D, time", older -> full date.
// LOCAL day boundaries, never UTC (day-boundary lesson, DATA_SYNC audit).
export const formatDayTime = (value, { emptyLabel = 'No time' } = {}) => {
  if (!value) return emptyLabel;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return emptyLabel;
  const now = new Date();
  const time = date.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayDelta = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);
  if (dayDelta === 0) return time;
  if (dayDelta === 1) return `Yesterday, ${time}`;
  if (date.getFullYear() === now.getFullYear()) {
    return `${date.toLocaleDateString([], { month: 'short', day: 'numeric' })}, ${time}`;
  }
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
};

// Split display for dense two-line list rows; never hide the date for older records.
export const formatListTimestamp = (value, now = new Date()) => {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return { time: '—', day: 'No date' };
  const start = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = (start(now) - start(date)) / 86400000;
  return {
    time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
    day: days === 0 ? 'Today' : days === 1 ? 'Yesterday' : date.toLocaleDateString([], { month: 'short', day: 'numeric', ...(date.getFullYear() !== now.getFullYear() ? { year: '2-digit' } : {}) }),
  };
};

