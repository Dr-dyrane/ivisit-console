import { supabase } from '../../lib/supabase';
import { isValidUUID } from '../../lib/utils';
import { applyQueryAbortSignal, throwIfQueryAborted } from '../queryAbort';

const CHUNK_SIZE = 100;

// Read only image fields of patient IDs already obtained from authorized
// emergency rows. Profile RLS remains authoritative (owner/admin in the
// current schema); a denied/missing read preserves the request snapshot or
// initials. The same isolated Supabase proxy serves Demo, never a live client.
export async function enrichRequestPatientAvatars(rows = [], abortSignal) {
  throwIfQueryAborted(abortSignal);
  const ids = [...new Set(rows.map(row => row?.user_id).filter(isValidUUID))];
  if (!ids.length) return rows;
  const chunks = [];
  for (let i = 0; i < ids.length; i += CHUNK_SIZE) chunks.push(ids.slice(i, i + CHUNK_SIZE));
  const results = await Promise.all(chunks.map(async chunk => {
    try {
      const result = await applyQueryAbortSignal(supabase.from('profiles')
        .select('id,image_uri,avatar_url').in('id', chunk), abortSignal);
      return result.error ? [] : (result.data || []);
    } catch {
      return [];
    }
  }));
  throwIfQueryAborted(abortSignal);
  const requested = new Set(ids);
  const profiles = new Map(results.flat().filter(row => requested.has(row?.id))
    .map(({ id, image_uri, avatar_url }) => [id, { id, image_uri, avatar_url }]));
  return rows.map(row => profiles.has(row.user_id)
    ? { ...row, patient_avatar_profile: profiles.get(row.user_id) }
    : row);
}
