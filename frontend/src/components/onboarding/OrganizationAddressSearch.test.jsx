import React from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { OrganizationAddressPredictions } from './OrganizationAddressSearch';

jest.mock('../../lib/supabase', () => ({ demoPreviewEnabled: true }));
let host, root, previousActFlag;
beforeEach(() => {
  previousActFlag = globalThis.IS_REACT_ACT_ENVIRONMENT;
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  jest.useFakeTimers();
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  jest.useRealTimers();
  globalThis.IS_REACT_ACT_ENVIRONMENT = previousActFlag;
});

const inputValue = async text => {
  const input = host.querySelector('input');
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(input, text);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await act(async () => { jest.advanceTimersByTime(400); });
};

test('only queries in the chosen country and applies one explicit address choice', async () => {
  const place = { formattedAddress: '12 Sample Street, Beirut', addressComponents: [
    {types:['country'], shortText:'LB'}, {types:['street_number'],longText:'12'},
    {types:['route'],longText:'Sample Street'}, {types:['locality'],longText:'Beirut'},
    {types:['administrative_area_level_1'],longText:'Beirut Governorate'},
  ], fetchFields: jest.fn(async () => {}) };
  const fetch = jest.fn(async () => ({ suggestions: [{ placePrediction: {
    placeId:'synthetic-12', text:'12 Sample Street, Beirut', toPlace:() => place,
  } }] }));
  const select = jest.fn();
  await act(async () => root.render(<OrganizationAddressPredictions country="LB" onSelect={select} onManual={jest.fn()}
    places={{ AutocompleteSuggestion: { fetchAutocompleteSuggestions: fetch }, AutocompleteSessionToken: class {} }} />));
  await inputValue('12');
  expect(fetch).not.toHaveBeenCalled();
  await inputValue('12 Sample');
  expect(fetch).toHaveBeenCalledWith(expect.objectContaining({ input:'12 Sample', includedRegionCodes:['lb'] }));
  expect(select).not.toHaveBeenCalled();
  await act(async () => [...host.querySelectorAll('button')].find(button => button.textContent.includes('12 Sample Street')).click());
  expect(select).toHaveBeenCalledWith({ address:'12 Sample Street', city:'Beirut', state:'Beirut Governorate', location:null });
});

test('provider failure keeps manual entry available', async () => {
  const manual = jest.fn();
  await act(async () => root.render(<OrganizationAddressPredictions country="NG" onSelect={jest.fn()} onManual={manual}
    places={{ AutocompleteSuggestion: { fetchAutocompleteSuggestions: async () => { throw new Error(); } }, AutocompleteSessionToken: class {} }} />));
  await inputValue('Sample Street');
  expect(host.querySelector('[role=status]').textContent).toMatch(/Suggestions are unavailable/);
  await act(async () => host.querySelector('button').click());
  expect(manual).toHaveBeenCalledTimes(1);
});
