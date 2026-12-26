import { getPhoneNavigationItems } from './mobileNavigation';

const WEEK = 7 * 24 * 60 * 60 * 1000;
const MIN_VISITS = 3;
const MARGIN = 1.9;
const scoreAt = (entry, now) => entry ? entry.score * Math.pow(2, -Math.max(0, now - entry.at) / WEEK) : 0;
export const emptyNavigationHistory = () => ({ entries: {}, lastId: null, favoriteId: null, ranked: [] });

export function adaptiveScope(auth, demo) {
  const { user, profile, orgId, assuranceState, loading } = auth;
  if (loading || assuranceState?.status !== 'satisfied' || !user?.id || user.id !== profile?.id || !profile.role) return null;
  return JSON.stringify([demo ? 'demo' : 'live', user.id, profile.role, profile.provider_type || '', orgId || profile.organization_id || '']);
}

export function adaptivePolicy(accessible, role, providerType) {
  const items = [...accessible.main, ...['ops','mgmt','finance','user'].flatMap(group => accessible[group]?.items || [])];
  const byPath = new Map(items.map(item => [item.path, item]));
  const dock = getPhoneNavigationItems(role, providerType);
  const core = new Set(dock.slice(0,2).map(item => byPath.get(item.path)?.id));
  const candidates = items.filter(item => !core.has(item.id) && item.id !== 'settings');
  return { items, byPath, allowedPaths: items.map(item => item.path), candidates,
    defaultId: dock.length === 3 ? byPath.get(dock[2].path)?.id : null, hasFlexibleSlot: dock.length === 3 };
}

export function sanitizeNavigationHistory(input, policy) {
  const ids = new Set(policy.items.map(item => item.id));
  const candidateIds = new Set(policy.candidates.map(item => item.id));
  const result = emptyNavigationHistory();
  for (const id of ids) {
    const entry = input?.entries?.[id];
    if (entry && Number.isFinite(entry.score) && entry.score >= 0 && Number.isFinite(entry.at) && entry.at >= 0 &&
      Number.isInteger(entry.visits) && entry.visits > 0) {
      result.entries[id] = { score: Math.min(24, entry.score), at: Math.min(Date.now(), entry.at), visits: Math.min(100, entry.visits) };
    }
  }
  if (ids.has(input?.lastId)) result.lastId = input.lastId;
  if (candidateIds.has(input?.favoriteId)) result.favoriteId = input.favoriteId;
  if (Array.isArray(input?.ranked)) result.ranked = [...new Set(input.ranked.filter(id => candidateIds.has(id)))];
  return result;
}

export function recordNavigationVisit(history, policy, canonicalPath, now = Date.now()) {
  const item = policy.byPath.get(canonicalPath);
  if (!item || item.id === history.lastId) return history;
  const next = sanitizeNavigationHistory(history, policy);
  const entry = next.entries[item.id];
  next.lastId = item.id;
  next.entries[item.id] = { score: Math.min(24, scoreAt(entry, now) + 1), at: now, visits: Math.min(100, (entry?.visits || 0) + 1) };
  const score = id => scoreAt(next.entries[id], now);
  const eligible = id => (next.entries[id]?.visits || 0) >= MIN_VISITS && score(id) >= 1;
  const ranked = [...next.ranked.filter(eligible), ...policy.candidates.map(item => item.id).filter(id => !next.ranked.includes(id) && eligible(id))];
  // Preserve ties and existing relative order; only a meaningful lead can move an item.
  for (let i = 1; i < ranked.length; i++) {
    let j = i;
    while (j > 0 && score(ranked[j]) >= score(ranked[j-1]) + MARGIN) {
      [ranked[j-1], ranked[j]] = [ranked[j], ranked[j-1]];
      j--;
    }
  }
  if (!eligible(next.favoriteId)) next.favoriteId = null;
  const incumbent = next.favoriteId || policy.defaultId;
  const challenger = ranked.find(id => id !== incumbent && score(id) >= score(incumbent) + MARGIN);
  if (policy.hasFlexibleSlot && challenger) next.favoriteId = challenger === policy.defaultId ? null : challenger;
  next.ranked = ranked;
  if (next.favoriteId) next.ranked = [next.favoriteId, ...ranked.filter(id => id !== next.favoriteId)];
  return next;
}

export function navigationPreference(history, policy) {
  const candidate = id => policy.candidates.find(item => item.id === id)?.path;
  return { allowedPaths: policy.allowedPaths, favoritePath: candidate(history.favoriteId),
    rankedPaths: history.ranked.map(candidate).filter(Boolean) };
}

// Demo history never reads or writes the live namespace; storage failures degrade to memory.
const storageFor = scope => JSON.parse(scope)[0] === 'demo' ? window.sessionStorage : window.localStorage;
const keyFor = scope => 'ivisit:adaptive-navigation:v1:' + scope;
export function readNavigationHistory(scope, policy) {
  if (!scope) return emptyNavigationHistory();
  try { return sanitizeNavigationHistory(JSON.parse(storageFor(scope).getItem(keyFor(scope))), policy); }
  catch { return emptyNavigationHistory(); }
}
export function writeNavigationHistory(scope, history) {
  if (!scope) return;
  try { storageFor(scope).setItem(keyFor(scope), JSON.stringify(history)); } catch { /* in-memory fallback */ }
}
