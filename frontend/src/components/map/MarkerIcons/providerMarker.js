// Founder Map visual reference: geographic point, translucent service identity,
// independent attention count. No raw patient labels or untrusted HTML.
const svg = (body) => '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="21" height="21" fill="none" stroke="currentColor" stroke-width="2.35" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+body+'</svg>';
const icons = {
  hospital: svg('<path d="M3 21h18M5 21V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v14M9 21v-4h6v4M12 8v6M9 11h6"/>'),
  ambulance: svg('<path d="M3 17v-6a2 2 0 0 1 2-2h9v8M14 11h4l3 3v3h-2M3 17h2m4 0h6M10 10v4M8 12h4"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/>'),
  bed: svg('<path d="M3 18V8m0 8h18v2m-18-6h18v4M7 12V9h5v3m2 0V8h4a3 3 0 0 1 3 3v1"/>'),
  emergency: svg('<circle cx="12" cy="8" r="4"/><path d="M4 21v-2a8 8 0 0 1 16 0v2"/>'),
  attention: svg('<path d="M4 18h16M6 18V11a6 6 0 0 1 12 0v7M12 2v2M3 5l2 2m16-2-2 2M4 22h16"/>'),
};
const escapeText = value => String(value || '').replace(/[&<>"']/g, letter=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[letter]));
export const PROVIDER_MAP_TONES = {hospital:'#6664cf',ambulance:'#226cd3',bed:'#08a87b',emergency:'#3274b0',attention:'#ca312e'};
export function getProviderMarkerHtml(type, record = {}, selected = false) {
  if (!['hospital','ambulance','emergency'].includes(type)) return null;
  const identity = type === 'emergency' ? record?.service_type === 'bed' ? 'bed' : record?.status === 'pending_approval' ? 'attention' : 'emergency' : type;
  const count = type === 'hospital' && Number.isSafeInteger(record?.networkAttention) && record.networkAttention>0 ? `${record.networkAttention}${record.networkExact?'':'+'}` : '';
  const label = type==='hospital' ? record?.name || record?.hospital_name : type==='ambulance' ? record?.call_sign || record?.vehicle_number : '';
  const heading = record?.heading ?? record?.bearing;
  const vector = type === 'ambulance' && Number.isFinite(heading) ? `<span class="provider-marker-vector" style="transform:rotate(${(heading%360+360)%360}deg)" aria-hidden="true"></span>` : '';
  const pickupId=type==='emergency' && record?.service_type==='ambulance' && record?.id ? ` data-map-pickup-id="${escapeText(record.id)}"` : '';
  return `<span${pickupId} class="provider-map-marker ${type==='emergency'?'provider-marker-person':''} ${selected?'provider-marker-selected':''} ${identity==='ambulance'?'provider-marker-ambulance':''}" style="--marker-tone:${PROVIDER_MAP_TONES[identity]}"><span class="provider-marker-ball">${icons[identity]}</span>${count?`<span class="provider-marker-count">${count}</span>`:''}${vector}${label?`<span class="provider-marker-label">${escapeText(label)}</span>`:''}</span>`;
}
