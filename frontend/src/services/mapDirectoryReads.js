import { demoPreviewEnabled, supabase } from '../lib/supabase';
import { isValidUUID } from '../lib/utils';
import { activeFleetOnly } from './fleetRetirementService';
import { applyQueryAbortSignal, createQueryAbortError, throwIfQueryAborted } from './queryAbort';

const PAGE_SIZE = 20;
const FLEET_DIRECTORY_COLUMNS = 'id,call_sign,vehicle_number,display_id,type,status';
const SOURCES = Object.freeze({
  facilities: { table: 'hospitals', columns: 'id,name,display_id,type,status,address', search: ['name', 'display_id', 'address'] },
  fleet: { table: 'ambulances', columns: FLEET_DIRECTORY_COLUMNS, recordColumns: FLEET_DIRECTORY_COLUMNS + ',hospital_id,organization_id', search: ['call_sign', 'display_id', 'vehicle_number'] },
});
const denied = () => Object.assign(new Error('Map directory is unavailable.'), { code: 'MAP_DIRECTORY_DENIED' });

function checkCurrent({ signal, isCurrent }) {
  throwIfQueryAborted(signal);
  if (typeof isCurrent !== 'function' || !isCurrent()) throw createQueryAbortError();
}

async function sessionFor(context) {
  checkCurrent(context);
  const { data, error } = await supabase.auth.getSession();
  checkCurrent(context);
  const session = data?.session;
  if (error || session?.user?.id !== context.actorId || !session?.access_token) throw denied();
  return session.access_token;
}

// Session and enabled platform role are rechecked after the read, not inferred
// from a cached profile or from public visibility of verified facilities.
async function verifyActor(context, expected) {
  const token = await sessionFor(context);
  if (expected && token !== expected.token) throw createQueryAbortError();
  const { data: identity, error } = await applyQueryAbortSignal(
    supabase.rpc('get_console_identity_projection'),
    context.signal
  );
  checkCurrent(context);
  const actor = identity?.profile;
  // Canonical profiles use role and the non-departed marker. Some legacy
  // projections expose an additional activity flag; fail closed when present.
  if (error || actor?.id !== context.actorId || actor?.role !== 'admin' ||
      actor.staff_departed_at !== null ||
      (actor.organization_id !== null && !isValidUUID(actor.organization_id)) ||
      (Object.hasOwn(actor, 'is_active') && actor.is_active !== true)) throw denied();
  if (expected && actor.organization_id !== expected.orgId) throw createQueryAbortError();
  if (await sessionFor(context) !== token) throw createQueryAbortError();
  return { token, orgId: actor.organization_id };
}

async function readDirectory(context, buildQuery, project, exact = false) {
  checkCurrent(context);
  const source = Object.hasOwn(SOURCES, context.stage) ? SOURCES[context.stage] : null;
  if (!source || !isValidUUID(context.actorId) || demoPreviewEnabled) throw denied();
  const actor = await verifyActor(context);
  checkCurrent(context);
  // A selected unit needs station scope for the canonical fresh record read; list pages do not.
  const columns = exact && source.recordColumns ? source.recordColumns : source.columns;
  const selection = supabase.from(source.table).select(columns);
  const scoped = context.stage === 'fleet' ? activeFleetOnly(selection) : selection;
  const { data, error } = await applyQueryAbortSignal(buildQuery(scoped, source), context.signal);
  checkCurrent(context);
  if (error) throw error;
  await verifyActor(context, actor);
  checkCurrent(context);
  return project(data, { ...source, columns });
}

// The result never retains fields outside the projection, even if a fixture
// or a changed transport happens to return a wider row.
function mapRecord(row, source) {
  if (!row || !isValidUUID(row.id)) return null;
  return Object.fromEntries(source.columns.split(',').map(key => [
    key, typeof row[key] === 'string' ? row[key] : null,
  ]));
}

export function readMapDirectoryPage({ search = '', offset = 0, ...context } = {}) {
  if (!Number.isSafeInteger(offset) || offset < 0 || offset > Number.MAX_SAFE_INTEGER - PAGE_SIZE) {
    return Promise.reject(new Error('Invalid Map directory offset.'));
  }
  const raw = String(search).trim().slice(0, 100);
  // Only letters/digits/hyphens become literal filter operands. Punctuation
  // splits words, and separators are never inserted into the PostgREST syntax.
  const pattern = raw.match(/[\p{L}\p{N}-]+/gu)?.join('%');
  return readDirectory(context, (query, source) => {
    if (isValidUUID(raw)) query = query.eq('id', raw);
    else if (pattern) query = query.or(source.search.map(key => `${key}.ilike.%${pattern}%`).join(','));
    else if (raw) query = query.eq('id', '00000000-0000-0000-0000-000000000000');
    return query.order('created_at', { ascending: false, nullsFirst: false })
      .order('id', { ascending: true }).range(offset, offset + PAGE_SIZE);
  }, (data, source) => {
    if (!Array.isArray(data)) throw new Error('Map directory results are unavailable.');
    return {
      rows: data.slice(0, PAGE_SIZE).map(row => mapRecord(row, source)).filter(Boolean),
      nextOffset: data.length > PAGE_SIZE ? offset + PAGE_SIZE : null,
    };
  });
}

export function readMapDirectoryRecord({ id, ...context } = {}) {
  if (!isValidUUID(id)) return Promise.reject(denied());
  return readDirectory(context, query => query.eq('id', id).maybeSingle(), (data, source) => (
    typeof data?.id === 'string' && data.id.toLowerCase() === id.toLowerCase() ? mapRecord(data, source) : null
  ), true);
}
