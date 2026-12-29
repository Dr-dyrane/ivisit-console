import { addressReady, countries, formatAddress, updateAddress, resultCountry } from './addressModel';

const draft = { country:'NG', state:'Lagos', city:'Lagos', district:'Ikeja',
  address:'Sample Road', unit:'3', postal:'100001' };

test('country changes invalidate the dependent address and optional region choice', () => {
  expect(new Set(countries.map(item => item.code)).size).toBe(249);
  expect(updateAddress(draft,'country','LB')).toEqual({country:'LB', state:'', city:'',
    district:'', address:'', unit:'', postal:'', noRegion:false});
  expect(updateAddress(draft,'city','Other')).toMatchObject({state:'Lagos', district:'', address:''});
});

test('no-region manual entry never substitutes a state for organization provisioning', () => {
  const value = { country:'SG', noRegion:true, city:'Singapore', address:'Sample Road' };
  expect(addressReady(value)).toBe(true);
  expect(addressReady(value,true)).toBe(false);
  expect(formatAddress(value)).toBe('Sample Road, Singapore, Singapore');
  expect(addressReady({...draft, address:'a'.repeat(240)})).toBe(false);
});

test('both geocoder and Places country identifiers are verified', () => {
  expect(resultCountry({address_components:[{types:['country'],short_name:'ng'}]})).toBe('NG');
  expect(resultCountry({addressComponents:[{types:['country'],shortText:'LB'}]})).toBe('LB');
  expect(resultCountry({})).toBe('');
});

test('a different street invalidates hidden unit and postal values', () => {
  expect(updateAddress(draft,'address',draft.address)).toEqual(draft);
  for (const address of ['', 'New Road']) {
    const changed = updateAddress(draft,'address',address);
    expect(changed).toMatchObject({unit:'', postal:'', city:'Lagos', district:'Ikeja'});
    expect(formatAddress(changed)).not.toContain('100001');
  }
});
