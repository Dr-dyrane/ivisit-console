import { addressReady, resultCountry } from '../address/addressModel';
export { countries as organizationCountries, isCountry as isOrganizationCountry } from '../address/addressModel';
export const organizationAddressReady = data => addressReady(data, true);

export function organizationAddressFromPlace(place, expectedCountry) {
  const components = Array.isArray(place?.addressComponents) ? place.addressComponents : [];
  const find = (...kinds) => kinds.map(kind => components.find(item => item.types?.includes(kind))).find(Boolean);
  const value = (...kinds) => String(find(...kinds)?.longText || '').trim();
  if (resultCountry(place) !== expectedCountry) return null;
  const street = [value('street_number'), value('route')].filter(Boolean).join(' ') ||
    value('premise') || String(place.formattedAddress || '').split(',')[0].trim();
  if (!street) return null;
  return {
    address: street.slice(0, 240),
    city: value('locality', 'postal_town', 'sublocality_level_1', 'administrative_area_level_3', 'administrative_area_level_2').slice(0, 80),
    state: value('administrative_area_level_1', 'administrative_area_level_2').slice(0, 80),
    location: null,
  };
}
