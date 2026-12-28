import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MobilePricingList } from './MobilePricingList';
import { MobileListRow } from '../canon';
import { Globe } from 'lucide-react';

jest.mock('../../../hooks/useFeedback', () => ({useFeedback: () => ({triggerFromEvent: jest.fn()})}));

const service = {id: 's', name: 'Consultation', family: 'service', amount: 45, updated_at: '2026-07-01'};
const room = {id: 'r', name: 'Private room', family: 'room', type: 'private', amount: 90, hospital_id: 'h', facilityName: 'Central Hospital'};

test('room and care prices use the canonical compact row, preserve scope, and open the exact record', () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  const onOpen = jest.fn();
  try {
    act(() => root.render(<MobilePricingList groups={[{key:'g',label:'Pricing',items:[service,room]}]} displayItems={[service,room,{...room,id:"duplicate",hospital_id:"other"}]} selectedIdSet={new Set()} onOpen={onOpen} />));
    const global = host.querySelector('[data-mobile-pricing-row="s"]');
    const facility = host.querySelector('[data-mobile-pricing-row="r"]');
    expect(global.textContent).toBe('Consultation$45.00');
    expect(global.getAttribute('aria-label')).toBe('Consultation, Care service, Platform fallback, $45.00');
    expect(global.querySelector('[data-row-trailing-value]').textContent).toBe('$45.00');
    expect(global.querySelector('.spatial-identity').className).toContain('bg-emerald-500/10');
    expect(facility.querySelector('.spatial-identity').className).toContain('bg-sky-500/10');
    expect(global.querySelector('[data-spatial-record-glyph=pricing]')).not.toBeNull();
    expect(facility.querySelector('[data-spatial-record-glyph=pricing]')).not.toBeNull();
    expect(global.querySelector('.spatial-identity').style.background).toBe('transparent');
    expect(facility.textContent).toBe('Private room$90.00 / night');
    expect(global.querySelector('[data-orb-status="platform"]')).toBeNull();
    expect(facility.querySelector('[data-orb-status="facility"]')).not.toBeNull();
    expect(facility.getAttribute('aria-label')).toContain('Central Hospital');
    expect(facility.querySelector('[data-row-trailing-value]').textContent).toBe('$90.00 / night');
    expect(global.className).toContain('hover:bg-foreground/[0.05]');
    expect(global.className).toContain('min-h-[72px]');
    expect(global.querySelector('.fading-text')).not.toBeNull();
    act(() => facility.dispatchEvent(new MouseEvent('click', {bubbles:true})));
    expect(onOpen).toHaveBeenCalledWith(room);
    // Existing callers still retain their rail by default.
    act(() => root.render(<MobileListRow item={service} icon={Globe} title="Other directory"/>));
    expect(host.textContent).toContain('New');
  } finally {
    act(() => root.unmount());
    host.remove();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
