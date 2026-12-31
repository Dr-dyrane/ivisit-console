import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {FacilityPricingWorkflow} from './FacilityPricingWorkflow';
import {listPricingFacilities} from '../../../services/pricing/facilityPricing';

jest.mock('../../../services/pricing/facilityPricing', () => ({listPricingFacilities: jest.fn()}));
jest.mock('../../mobile/MobileDetailSheet', () => ({MobileDetailSheet: ({workflow,mobileStack}) => <div data-stack={String(Boolean(mobileStack))}>{workflow}</div>}));
jest.mock('./FacilityPriceEditor', () => ({FacilityPriceEditor: ({hospitalId,onBack}) => <button onClick={onBack}>Editing {hospitalId}</button>}));

let host, root;
const button = name => [...host.querySelectorAll('button')].find(item => item.textContent.includes(name));
const click = async node => act(async () => node.click());
const type = async (input,text) => act(async () => {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,text);
  input.dispatchEvent(new Event('input',{bubbles:true}));
});
const tick = async ms => act(async () => jest.advanceTimersByTime(ms));
const field = () => host.querySelector('[aria-label="Search facilities"]');
const mount = async () => act(async () => root.render(<FacilityPricingWorkflow entry={{}} onClose={jest.fn()}/>));

beforeEach(() => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  listPricingFacilities.mockReset();
  jest.useFakeTimers();
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  jest.useRealTimers();
  delete globalThis.IS_REACT_ACT_ENVIRONMENT;
});

test('suggests matches while typing without losing focus and opens the exact facility', async () => {
  let resolveWest;
  listPricingFacilities
    .mockResolvedValueOnce({rows:[{id:'a',name:'Northside',address:'West Road'}],hasMore:true})
    .mockImplementationOnce(() => new Promise(resolve => { resolveWest = resolve; }))
    .mockResolvedValue({rows:[{id:'b',name:'Northside',address:'East Road',display_id:'H-12'}],hasMore:false});
  await mount();
  const input = field();
  expect(host.querySelector('[data-stack]').dataset.stack).toBe('true');
  input.focus();
  expect(input.placeholder).toBe('e.g. Northside Hospital');
  expect(button('Find')).toBeUndefined();
  await type(input,'West');
  await tick(299);
  expect(listPricingFacilities).toHaveBeenCalledTimes(1);
  await tick(1);
  expect(listPricingFacilities).toHaveBeenLastCalledWith({search:'West',page:0});
  expect(button('West Road').disabled).toBe(true);
  await type(input,'East Road');
  await tick(300);
  expect(button('East Road')).toBeDefined();
  await act(async () => resolveWest({rows:[{id:'a',name:'Northside',address:'West Road'}],hasMore:false}));
  expect(host.textContent).not.toContain('West Road');
  expect(listPricingFacilities).toHaveBeenLastCalledWith({search:'East Road',page:0});
  expect(field()).toBe(input);
  expect(document.activeElement).toBe(input);
  await click(button('East Road'));
  expect(button('Editing b')).toBeDefined();
  await click(button('Editing b'));
  expect(field().value).toBe('East Road');
});

test('uses pages without appending an endless list', async () => {
  listPricingFacilities
    .mockResolvedValueOnce({rows:[{id:'a',name:'Alpha'}],hasMore:true})
    .mockResolvedValueOnce({rows:[{id:'z',name:'Zulu'}],hasMore:false});
  await mount();
  await click(button('Next'));
  expect(host.textContent).toContain('Zulu');
  expect(host.textContent).not.toContain('Alpha');
  expect(button('Previous')).toBeDefined();
  expect(listPricingFacilities).toHaveBeenLastCalledWith({search:'',page:1});
});
