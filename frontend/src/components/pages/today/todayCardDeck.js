// The four glance slots are a role-scoped, presentation-only deck. The hero,
// recommendations, quick actions and data ownership keep their existing contracts.
import { countOrNull } from './todayRoleModel';

const action = (label, value, path, tone = 'muted') => ({ label, value, path, tone });
const metric = (label, count, path, tone = 'primary', extras = {}) => (
  { label, value: count == null ? 'Unavailable' : String(count), path, tone: count == null ? 'muted' : count === 0 ? 'success' : tone, observedCount: count, ...extras }
);
const account = () => action('Account', 'Settings', '/settings');
const help = () => action('Help', 'Available', '/support-tickets');
const notices = () => action('Notifications', 'Open', '/notifications');
const search = () => action('Search', 'Find', '/search');
const map = () => action('Live map', 'Open', '/map', 'primary');
const stats = () => action('Stats', 'Open', '/analytics', 'primary');
const access = (value = 'Limited') => action('Access', value, '/settings', 'muted');

export function buildTodayCardDeck({ roleKind, providerType, live, emergencyStats, approvalCount, visitCount, doctorCount, orgUnlinked, skippedOnboarding }) {
  const active = countOrNull(emergencyStats?.active, live);
  const pending = countOrNull(emergencyStats?.pending_approval ?? emergencyStats?.pending, live);
  const requests = metric('Active requests', active, '/emergencies', 'primary', {
    requestScope: 'active',
    // A snapshot of the exact active population, not a fabricated time-series.
    composition: active > 0 && pending != null && pending >= 0 && pending <= active
      ? { value: pending, total: active, label: `${pending} to review` } : null,
  });
  const roster = doctorCount == null
    ? action('Roster', 'Doctors', '/doctors')
    : metric('Roster', doctorCount, '/doctors', 'primary', { unit: 'Doctors' });
  const approvals = metric('Approvals', countOrNull(approvalCount, live), '/verification', 'warning', { unit: 'Waiting' });
  if (roleKind === 'admin') return [requests, approvals, roster, stats()];
  if (roleKind === 'org_admin' && orgUnlinked) return [
    action('Organization', 'Not linked', '/settings', 'warning'), access('Ask admin'), notices(), search(),
  ];
  if (roleKind === 'org_admin') return [requests, action('Facilities', 'Review', '/hospitals'), roster, stats()];
  if (roleKind === 'driver') return [
    metric('Assigned requests', countOrNull(emergencyStats?.mine, live), '/emergencies', 'primary', { requestScope:'all' }),
    map(), help(), account(),
  ];
  if (roleKind === 'dispatcher') return [requests, map(), account(), notices()];
  if (roleKind === 'provider' && providerType === 'pharmacy') return [requests, help(), account(), notices()];
  if (roleKind === 'provider') return [metric('Visits', countOrNull(visitCount, live), '/visits', 'primary', {unit:'Today'}), requests, help(), account()];
  if (roleKind === 'sponsor') return [action('Impact', 'Open report', '/analytics', 'primary'), access('Read only'), notices(), search()];
  return [action('Setup', skippedOnboarding ? 'Resume' : 'Settings', skippedOnboarding ? '/onboarding' : '/settings', 'warning'), access('Ask admin'), notices(), search()];
}

// Only observed, finite, nonnegative measurements count. No seeded/demo-only trend,
// synthetic history, or cross-account persistence. Point timestamps reflect sampling.
export const appendCardObservation = (samples, value, time) => {
  if (!Number.isFinite(value) || value < 0 || !Number.isFinite(time)) return [];
  const last = samples[samples.length - 1];
  if (last?.value === value || (last && time <= last.time)) return samples;
  return [...samples.slice(-7), { value, time }];
};

export function buildCardTrend(samples = []) {
  if (samples.length < 3 || samples.some(s => !Number.isFinite(s.value) || !Number.isFinite(s.time))) return null;
  const first = samples[0], last = samples[samples.length - 1];
  const min = Math.min(...samples.map(s => s.value)), max = Math.max(...samples.map(s => s.value));
  if (last.time <= first.time || max <= min) return null;
  const points = samples.map(({value,time}) => `${(2 + 40 * ((time-first.time)/(last.time-first.time))).toFixed(1)},${(20 - 18 * (value-min)/(max-min)).toFixed(1)}`).join(' ');
  const delta = last.value-first.value;
  return {points, shortLabel: `${delta > 0 ? '+' : ''}${delta} since open`, label: `Since opening Today: ${delta > 0 ? '+' : ''}${delta}`};
}
