// These are bounded, role-filtered Map snapshot rows, not an unrestricted directory.
const clean = value => typeof value === 'string' ? value.trim() : '';
const normalize = value => clean(value).normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const fields = (kind, data) => kind === 'facilities'
  ? [data.name, data.display_id, data.address, data.city, data.state]
  : [data.name, data.call_sign, data.display_id, data.vehicle_number, data.type];

export function searchMapDirectory(records, kind, query) {
  const terms = normalize(query).split(/\s+/).filter(Boolean);
  if (!terms.length) return records;
  return records.filter(({data}) => {
    const text = fields(kind, data).map(normalize).join(' ');
    return terms.every(term => text.includes(term));
  });
}

export function mapDirectoryReference(kind, data) {
  const parts = kind === 'facilities'
    ? [data.address || [data.city, data.state].map(clean).filter(Boolean).join(', '), data.display_id]
    : [data.call_sign === data.name || !data.name ? null : data.call_sign, data.vehicle_number, data.display_id];
  return [...new Set(parts.map(clean).filter(Boolean))].join(' · ');
}
