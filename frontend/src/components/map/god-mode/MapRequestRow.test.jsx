import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MapRequestRow } from './MapRequestRow';

test('Map requests reuse the canonical identity and accessible status without printing duplicate status or a reference line', () => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('section');
  host.setAttribute('data-app-map-sheet', '');
  const root = createRoot(host);
  const open = jest.fn();
  const bed = { id: 'bed-1', display_id: 'BR-001', patient_name: 'Case A', service_type: 'bed', status: 'pending_approval', created_at: '2026-12-29T12:00:00Z' };
  const ride = { ...bed, id: 'ride-1', display_id: 'AR-001', service_type: 'ambulance', status: 'accepted' };
  try {
    act(() => root.render(<>
      <MapRequestRow request={bed} statusImplied selected onOpen={open} />
      <MapRequestRow request={ride} onOpen={open} />
    </>));
    const [bedRow, rideRow] = host.querySelectorAll('[data-map-request-row]');
    expect(bedRow.dataset.mapRequestRow).toBe('bed-1');
    expect(rideRow.dataset.mapRequestRow).toBe('ride-1');
    expect(bedRow.getAttribute('aria-current')).toBe('true');
    expect(rideRow.hasAttribute('aria-current')).toBe(false);
    expect(bedRow.getAttribute('aria-label')).toMatch(/Case A.*Needs attention.*bed/i);
    expect(rideRow.getAttribute('aria-label')).toMatch(/Case A.*Accepted.*ambulance/i);
    expect(bedRow.querySelector('[data-orb-status="pending_approval"]')).not.toBeNull();
    expect(rideRow.querySelector('[data-orb-status="accepted"]')).not.toBeNull();
    expect(bedRow.querySelector('[data-request-timestamp]')).not.toBeNull();
    expect(host.textContent).not.toMatch(/Needs attention|Accepted|BR-001|AR-001/i);
    act(() => rideRow.click());
    expect(open).toHaveBeenCalledTimes(1);
    expect(open.mock.calls[0][0].currentTarget.closest('[data-app-map-sheet]')).toBe(host);
  } finally {
    act(() => root.unmount());
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
});
