import React, {act} from 'react';
import {createRoot} from 'react-dom/client';
import {HospitalPricingSection} from './HospitalPricingSection';
import {loadFacilityPricing,changeFacilityPrice} from '../../../services/pricing/facilityPricing';

jest.mock('../../../services/pricing/facilityPricing', () => ({
  loadFacilityPricing:jest.fn(), changeFacilityPrice:jest.fn(),
  parseFacilityPriceInput: value => /^\d{1,9}(\.\d{1,2})?$/.test(String(value)) ? Number(value) : null,
}));
const fixture = {facility:{name:'Northside Hospital',id:'facility-a'},rows:[{
  id:'default',family:'service',type:'consultation',name:'Consultation',amount:10,source:'fallback',hospitalId:'facility-a',
}]};

describe('hospital price editor', () => {
  let host,root;
  const click = async (label) => {
    const button=Array.from(host.querySelectorAll('button')).find(b=>b.textContent.includes(label));
    expect(button).toBeTruthy();
    await act(async()=>button.click());
  };
  beforeEach(async()=>{
    jest.clearAllMocks();
    globalThis.IS_REACT_ACT_ENVIRONMENT=true;
    host=document.createElement('div');document.body.appendChild(host);root=createRoot(host);
    loadFacilityPricing.mockResolvedValue(fixture);
    await act(async()=>root.render(<HospitalPricingSection hospitalId="facility-a" />));
  });
  afterEach(async()=>{await act(async()=>root.unmount());host.remove();delete globalThis.IS_REACT_ACT_ENVIRONMENT;});
  test('an unconfigured bed does not promise a default rate',async()=>{
    loadFacilityPricing.mockResolvedValueOnce({...fixture,rows:[{
      family:'room',type:'standard',name:'Standard Bed',amount:null,source:'unconfigured',hospitalId:'facility-a',
    }]});
    await act(async()=>root.render(<HospitalPricingSection key="workspace" hospitalId="facility-a" workspace startOpen />));
    await click('Standard Bed');
    expect(host.textContent).toContain('Set a price for this hospital.');
    expect(host.textContent).not.toContain('Uses the default rate.');
    expect(changeFacilityPrice).not.toHaveBeenCalled();
  });
  test('loads only after opening and requires explicit review before the save command',async()=>{
    expect(loadFacilityPricing).not.toHaveBeenCalled();
    await click('View hospital prices');
    expect(loadFacilityPricing).toHaveBeenCalledWith('facility-a');
    expect(host.textContent).toContain('Default price');
    expect([...host.querySelectorAll('button')].find(b=>b.textContent.includes('Consultation')).querySelector('.lucide-chevron-right')).toBeNull();
    await click('Consultation');
    await click('Continue');
    expect(host.textContent).toContain('This sets the price for Northside Hospital only.');
    expect(changeFacilityPrice).not.toHaveBeenCalled();
    changeFacilityPrice.mockResolvedValue({...fixture,rows:[{...fixture.rows[0],source:'facility'}]});
    await click('Save price');
    expect(changeFacilityPrice).toHaveBeenCalledTimes(1);
    expect(host.textContent).toContain('Price updated.');
    expect(host.textContent).toContain('Hospital price');
  });
  test('wide pricing context keeps real rate disclosure and resumes the exact selected price draft',async()=>{
    const expanded={...fixture,rows:[...fixture.rows,{id:'other',family:'room',type:'icu',name:'ICU Bed',amount:400,source:'fallback',hospitalId:'facility-a'}]};
    loadFacilityPricing.mockResolvedValue(expanded);
    await act(async()=>root.render(<HospitalPricingSection hospitalId="facility-a" startOpen workspace wide/>));
    await click('Consultation');
    expect(host.querySelector('#hospital-price-input')).toBeNull();
    await click('Edit price');
    const input=host.querySelector('#hospital-price-input');
    await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'25');input.dispatchEvent(new Event('input',{bubbles:true}));});
    const row=Array.from(host.querySelectorAll('[data-hospital-workflow-overview] button')).find(b=>b.textContent.includes('ICU Bed'));
    expect(row.querySelector('[data-row-chevron]')).toBeNull();await act(async()=>row.click());
    expect(host.textContent).toContain('Rate details');expect(host.querySelector('#hospital-price-input')).toBeNull();
    await click('Return to draft');expect(host.querySelector('#hospital-price-input').value).toBe('25');
    expect(changeFacilityPrice).not.toHaveBeenCalled();
  });
  test('fleet pricing opens only the exact facility care level and discloses read before edit',async()=>{
    const scopeRule={family:'service',type:'ambulance_advanced'};
    const exact={id:'price-als',family:'service',type:'ambulance_advanced',name:'Advanced Ambulance',amount:125,source:'fallback',hospitalId:'facility-a'};
    loadFacilityPricing.mockResolvedValue({...fixture,rows:[...fixture.rows,exact,{...exact,id:'price-bls',type:'ambulance',name:'Basic Ambulance'}]});
    await act(async()=>root.render(<HospitalPricingSection hospitalId="facility-a" scopeRule={scopeRule} startOpen workspace embedded/>));
    expect(host.textContent).toContain('Ambulance pricing');
    expect(host.textContent).toContain('Advanced Ambulance');
    expect(host.textContent).not.toContain('Basic Ambulance');
    expect(host.textContent).not.toContain('Consultation');
    expect(host.querySelector('#hospital-price-input')).toBeNull();
    await click('Advanced Ambulance');await click('Edit price');
    const input=host.querySelector('#hospital-price-input');
    await act(async()=>{Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(input,'175');input.dispatchEvent(new Event('input',{bubbles:true}));});
    await click('Continue');
    expect(changeFacilityPrice).not.toHaveBeenCalled();
    changeFacilityPrice.mockResolvedValue({...fixture,rows:[{...exact,source:'facility',amount:175}]});
    await click('Save changes');
    expect(changeFacilityPrice).toHaveBeenCalledWith({hospitalId:'facility-a',selected:exact,amount:'175'});
    expect(host.textContent).toContain('Price updated.');
  });
  test('missing exact canonical tier does not open unrelated edit or fallback',async()=>{
    await act(async()=>root.render(<HospitalPricingSection hospitalId="facility-a" scopeRule={{family:'service',type:'ambulance_critical'}} startOpen workspace embedded/>));
    expect(host.textContent).toContain('No exact canonical rate');
    expect(host.textContent).not.toContain('Consultation');
    expect(host.querySelector('#hospital-price-input')).toBeNull();
    expect(changeFacilityPrice).not.toHaveBeenCalled();
  });
  test('unconfirmed save shows reload, never a success or silent retry',async()=>{
    changeFacilityPrice.mockRejectedValue(new Error('unknown'));
    await click('View hospital prices');await click('Consultation');await click('Continue');await click('Save price');
    expect(host.textContent).toContain('The change could not be confirmed');
    expect(host.textContent).not.toContain('Price updated.');
    expect(changeFacilityPrice).toHaveBeenCalledTimes(1);
    await click('Reload prices');
    expect(loadFacilityPricing).toHaveBeenCalledTimes(2);
  });
});
