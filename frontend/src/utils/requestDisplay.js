/**
 * requestDisplay.js - CANONICAL shared request-display helpers.
 *
 * Extracted verbatim from components/pages/EmergencyRequestsPage.jsx per the
 * 2026-07-09 cross-lane arbitration (mobile lane owns shared extractions this
 * batch). The desktop page still holds local copies of these helpers and will
 * adopt these imports in the next desktop batch - do NOT let the two copies
 * drift; any behaviour change lands HERE first.
 */

import { isCashPaymentMethod } from './emergencyRequestMapper';

// Day-aware timestamp: clock-time alone made a 3-week-old request read like today's.
// today -> "2:14 PM"; yesterday -> "Yesterday, 2:14 PM"; this year -> "Jun 18, 2:14 PM";
// older -> "Jun 18, 2025".
export const formatRequestDayTime = (value) => {
  if (!value) return 'No time';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'No time';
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

// Payment states that mean cash has been settled - anything else on a cash request
// stays visibly flagged for the operator.
const SETTLED_PAYMENT_STATUSES = new Set(['settled', 'succeeded', 'completed', 'paid']);
export const isUnsettledCashRequest = (request) => (
  isCashPaymentMethod(request?.payment_method) &&
  !SETTLED_PAYMENT_STATUSES.has(String(request?.payment_status || '').toLowerCase())
);

// Split display for dense two-line list rows; never hide the date for older requests.
export const formatRequestListTimestamp = (value, now = new Date()) => {
  const date = value ? new Date(value) : null;
  if (!date || Number.isNaN(date.getTime())) return { time: '—', day: 'No date' };
  const start = d => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  const days = (start(now) - start(date)) / 86400000;
  return {
    time: date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
    day: days === 0 ? 'Today' : days === 1 ? 'Yesterday' : date.toLocaleDateString([], { month: 'short', day: 'numeric', ...(date.getFullYear() !== now.getFullYear() ? { year: '2-digit' } : {}) }),
  };
};

// The request row clock is the authoritative request record's activity clock.
// Historic/sparse rows may fall back to their actual creation timestamp, never now.
export const getRequestActivityTimestamp = (request) => {
  const valid = value => typeof value === 'string' && value.trim() !== '' && Number.isFinite(Date.parse(value));
  return valid(request?.updated_at) ? request.updated_at : valid(request?.created_at) ? request.created_at : null;
};

export const sortRequestsByActivity = (requests, direction = 'desc') => [...requests].sort((a, b) => {
  const left = getRequestActivityTimestamp(a);
  const right = getRequestActivityTimestamp(b);
  if (!left || !right) return left ? -1 : right ? 1 : 0;
  return (Date.parse(left) - Date.parse(right)) * (direction === 'asc' ? 1 : -1);
});
