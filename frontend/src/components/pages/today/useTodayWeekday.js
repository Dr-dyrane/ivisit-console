import { useEffect, useState } from 'react';

// The operational route remains Today. Its visible heading reflects the
// device calendar, not a reporting-window filter or a UTC server date.
export function getTodayWeekday(date = new Date(), locale) {
  return new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(date);
}

export function millisecondsUntilLocalMidnight(date) {
  // Calendar arithmetic is deliberate: a DST day is not always 24 hours.
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 1).getTime() - date.getTime();
}

export function useTodayWeekday() {
  const [weekday, setWeekday] = useState(getTodayWeekday);

  useEffect(() => {
    let timer;
    const refresh = () => {
      window.clearTimeout(timer);
      const now = new Date();
      setWeekday(getTodayWeekday(now));
      timer = window.setTimeout(refresh, Math.max(1, millisecondsUntilLocalMidnight(now)));
    };
    // Browser suspension and travel can invalidate a scheduled local midnight.
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return weekday;
}
