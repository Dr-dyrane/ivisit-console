import { isOrganizationCountry, organizationAddressFromPlace, organizationAddressReady, organizationCountries } from './organizationAddress';

const component = (type, longText, shortText = longText) => ({ types: [type], longText, shortText });
const beirut = { addressComponents: [
  component('country', 'Lebanon', 'LB'), component('street_number', '12'),
  component('route', 'Sample Street'), component('locality', 'Beirut'),
  component('administrative_area_level_1', 'Beirut Governorate'),
] };

test('uses real country codes including pilot and existing geographies', () => {
  expect(organizationCountries).toHaveLength(249);
  expect(['LB', 'NG', 'US', 'GB'].every(isOrganizationCountry)).toBe(true);
  expect(isOrganizationCountry('ZZ')).toBe(false);
});

test('requires country and real address inputs before advancing', () => {
  const draft = { address: '12 Sample Street', city: 'Beirut', state: 'Beirut Governorate' };
  expect(organizationAddressReady(draft)).toBe(false);
  expect(organizationAddressReady({ ...draft, country: 'LB' })).toBe(true);
  expect(organizationAddressReady({ ...draft, country: 'LB', state: '' })).toBe(false);
});

test('fills only user-selected, same-country address parts and never invents a region', () => {
  expect(organizationAddressFromPlace(beirut, 'LB')).toEqual({
    address: '12 Sample Street', city: 'Beirut', state: 'Beirut Governorate', location: null,
  });
  expect(organizationAddressFromPlace(beirut, 'NG')).toBeNull();
  expect(organizationAddressFromPlace({ addressComponents: beirut.addressComponents.slice(0, 4) }, 'LB').state).toBe('');
});
