import { supabase } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
import { saveRoomPricing, saveServicePricing } from './commands';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const families = {
  service: {table: 'service_pricing', type: 'service_type', name: 'service_name', amount: 'base_price', save: saveServicePricing},
  room: {table: 'room_pricing', type: 'room_type', name: 'room_name', amount: 'price_per_night', save: saveRoomPricing},
};

const fail = (code) => Object.assign(new Error('Facility pricing could not be verified.'), {code});

const verifyFacility = async (hospitalId) => {
  if (!UUID.test(hospitalId || '')) throw fail('facility_required');
  // Recheck actor and exact facility, never rely on a displayed organization name.
  const user = await getCurrentUser({force: true, quiet: true});
  if (!['admin', 'org_admin'].includes(user?.role) ||
      (user.role === 'org_admin' && !user.organization_id)) throw fail('facility_denied');
  let query = supabase.from('hospitals').select('id,organization_id,name').eq('id', hospitalId);
  if (user.role === 'org_admin') query = query.eq('organization_id', user.organization_id);
  const {data, error} = await query.single();
  if (error || !data?.organization_id || data.id !== hospitalId ||
      (user.role === 'org_admin' && data.organization_id !== user.organization_id)) throw fail('facility_denied');
  return data;
};

const validAmount = (value) => (
  (typeof value === 'number' || (typeof value === 'string' && value.trim() !== '')) &&
  Number.isFinite(Number(value)) && Number(value) >= 0
);

const readFamily = async (hospitalId, family) => {
  const config = families[family];
  const {data, count, error} = await supabase.from(config.table)
    .select('id,hospital_id,' + [config.type, config.name, config.amount, 'description', 'updated_at'].join(','), {count: 'exact'})
    .or(`hospital_id.is.null,hospital_id.eq.${hospitalId}`).limit(500);
  if (error || !Array.isArray(data) || count !== data.length) throw fail('incomplete_prices');
  const groups = new Map();
  for (const row of data) {
    if (!row.id || !row[config.type] || !row[config.name] ||
        (row.hospital_id !== null && row.hospital_id !== hospitalId) || !validAmount(row[config.amount])) throw fail('invalid_price');
    const key = row[config.type];
    const group = groups.get(key) || {};
    const slot = row.hospital_id ? 'facility' : 'fallback';
    if (group[slot]) throw fail('ambiguous_price');
    group[slot] = row;
    groups.set(key, group);
  }
  return Array.from(groups, ([type, group]) => {
    const row = group.facility || group.fallback;
    return {
      family, type, name: row[config.name], amount: Number(row[config.amount]),
      description: row.description ?? null, source: group.facility ? 'facility' : 'fallback',
      id: row.id, updatedAt: row.updated_at ?? null, hospitalId,
    };
  }).sort((a,b) => a.name.localeCompare(b.name));
};

export const loadFacilityPricing = async (hospitalId) => {
  const facility = await verifyFacility(hospitalId);
  const [services, rooms] = await Promise.all([readFamily(hospitalId, 'service'), readFamily(hospitalId, 'room')]);
  return {facility, rows: [...services, ...rooms]};
};

export const parseFacilityPriceInput = (value) => {
  const stringValue = String(value ?? '').trim();
  if (!/^\d{1,9}(\.\d{1,2})?$/.test(stringValue)) return null;
  return Number(stringValue);
};

export const changeFacilityPrice = async ({hospitalId, selected, amount}) => {
  const parsed = parseFacilityPriceInput(amount);
  const config = families[selected?.family];
  if (parsed === null || !config || selected.hospitalId !== hospitalId) throw fail('invalid_change');
  // Only change a known service type for the exact facility. Re-read before
  // sending the existing guarded RPC; a concurrent server-side writer can
  // still race this read (the existing receiver has no CAS).
  await verifyFacility(hospitalId);
  const rows = await readFamily(hospitalId, selected.family);
  const current = rows.find(row => row.type === selected.type);
  if (!current || ['source','id','updatedAt','amount','name','description'].some(key => current[key] !== selected[key])) throw fail('price_changed');
  const result = await config.save({
    id: current.source === 'facility' ? current.id : null,
    hospital_id: hospitalId,
    [config.type]: current.type,
    [config.name]: current.name,
    [config.amount]: parsed,
    description: current.description,
  });
  if (result?.success !== true) throw fail('save_unconfirmed');
  const verified = await loadFacilityPricing(hospitalId);
  const saved = verified.rows.find(row => row.family === selected.family && row.type === selected.type);
  if (saved?.source !== 'facility' || saved.amount !== parsed) throw fail('save_unconfirmed');
  return verified;
};
