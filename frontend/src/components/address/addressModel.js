const codes = 'AD AE AF AG AI AL AM AO AQ AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BQ BR BS BT BV BW BY BZ CA CC CD CF CG CH CI CK CL CM CN CO CR CU CV CW CX CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GF GG GH GI GL GM GN GP GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MQ MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RE RO RS RU RW SA SB SC SD SE SG SH SI SJ SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TK TL TM TN TO TR TT TV TW TZ UA UG UM US UY UZ VA VC VE VG VI VN VU WF WS YE YT ZA ZM ZW'.split(' ');

const names = typeof Intl.DisplayNames === 'function' ? new Intl.DisplayNames(['en'], { type: 'region' }) : null;
export const countries = codes.map(code => ({ code, label: names?.of(code) || code }))
  .sort((a, b) => a.label.localeCompare(b.label, 'en'));
export const isCountry = code => codes.includes(code);

const clean = value => typeof value === 'string' ? value.trim() : '';
export const countryName = code => countries.find(item => item.code === code)?.label || '';
export const regionName = code => ({
  NG: 'State', US: 'State', AU: 'State or territory', CA: 'Province or territory',
  LB: 'Governorate', AE: 'Emirate', JP: 'Prefecture', GB: 'County or region',
  IN: 'State or union territory', KE: 'County', ZA: 'Province', BR: 'State',
}[code] || 'State, province or region');

export function updateAddress(draft, field, value) {
  const next = { ...draft, [field]: value };
  if (draft[field] === value) return next;
  const order = ['country', 'state', 'city', 'district', 'address', 'unit', 'postal'];
  const index = order.indexOf(field);
  if (index >= 0 && index <= order.indexOf('address')) {
    for (const key of order.slice(index + 1)) next[key] = '';
  }
  if (field === 'country' || field === 'state') next.noRegion = false;
  if (field === 'noRegion') Object.assign(next, { state: '', city: '', district: '', address: '', unit: '', postal: '' });
  return next;
}

export const regionReady = (draft, organization) =>
  clean(draft.state).length >= (organization ? 2 : 1) || (!organization && draft.noRegion === true);
export const localityReady = (draft, organization) =>
  isCountry(draft.country) && regionReady(draft, organization) && clean(draft.city).length >= (organization ? 2 : 1);

// Street line only for the organization receiver. City and state have their own fields.
export const streetLine = draft => [draft.address, draft.unit, draft.district].map(clean).filter(Boolean).join(', ');
export const formatAddress = draft =>
  [streetLine(draft), draft.city, draft.state, draft.postal, countryName(draft.country)]
    .map(clean).filter(Boolean).join(', ');
export const addressReady = (draft, organization = false) =>
  localityReady(draft, organization) && clean(draft.address).length >= (organization ? 4 : 1) &&
  (organization ? streetLine(draft) : formatAddress(draft)).length <= 240;

export function scopedQuery(query, draft) {
  return [query, draft?.district, draft?.city, draft?.state].map(clean).filter(Boolean).join(', ');
}

export function resultCountry(place) {
  const component = (place?.addressComponents || place?.address_components || [])
    .find(item => item.types?.includes('country'));
  return (component?.shortText || component?.short_name || '').toUpperCase();
}
