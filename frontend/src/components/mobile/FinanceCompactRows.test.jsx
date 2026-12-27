import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MobileWalletActivityRow } from './wallet/MobileWalletActivity';
import { MobileInsuranceRow } from './insurance/MobileInsuranceRow';

jest.mock('../../hooks/useFeedback', () => ({ useFeedback: () => ({ triggerFromEvent: jest.fn() }) }));

const fixture = (component, selector, check) => {
  globalThis.IS_REACT_ACT_ENVIRONMENT = true;
  const host = document.createElement('div');
  document.body.appendChild(host);
  const root = createRoot(host);
  try {
    act(() => root.render(component));
    const row = host.querySelector(selector);
    expect(row).not.toBeNull();
    expect(row.querySelector('.lucide-chevron-right')).toBeNull();
    expect(row.textContent).not.toContain('New');
    check(row);
  } finally {
    act(() => root.unmount());
    host.remove();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  }
};

test('payment preserves an actual amount once without a legacy status rail', () => {
  const onOpen = jest.fn();
  const item = { id: 'synthetic-payment', status: 'pending', amount: 25, currency: 'USD', created_at: '2026-12-26T01:00:00Z' };
  fixture(<MobileWalletActivityRow item={item} activeTab="payments" formatCurrency={(amount, currency) => currency + ' ' + amount} onOpen={onOpen}/>, '[data-mobile-payment-row]', row => {
    expect(row.querySelector('[data-row-trailing-value]').textContent).toBe('USD 25');
    expect(row.querySelector('[data-orb-status="pending"]')).not.toBeNull();
    expect(row.querySelector('[data-clc-subtext]').textContent).not.toMatch(/pending/i);
    expect(row.querySelector('[data-row-trailing-value]').textContent).not.toMatch(/^[+-]/);
    expect(row.textContent.match(/USD 25/g)).toHaveLength(1);
    act(() => row.dispatchEvent(new MouseEvent('click', { bubbles: true })));
    expect(onOpen).toHaveBeenCalledWith(item);
  });
});

test('unavailable amount is not a synthetic zero', () => {
  fixture(<MobileWalletActivityRow item={{ id: 'missing' }} activeTab="payments" formatCurrency={jest.fn()} onOpen={() => {}}/>, '[data-mobile-payment-row]', row => {
    expect(row.querySelector('[data-row-trailing-value]').textContent).toBe('Unavailable');
  });
});

test('policy right meta states percent instead of assuming a dollar amount', () => {
  fixture(<MobileInsuranceRow policy={{ id: 'synthetic-policy', policy_holder_name: 'Sample holder', provider_name: 'Sample payer', coverage_percentage: 0, verified: true, status: 'active' }} onOpen={() => {}}/>, '[data-mobile-insurance-row]', row => {
    expect(row.querySelector('[data-row-trailing-value]').textContent).toBe('0%');
    expect(row.querySelector('[data-clc-subtext]').textContent).toBe('Sample payer');
    expect(row.querySelector('[data-orb-status="verified"]')).not.toBeNull();
    expect(row.textContent).not.toContain('$');
  });
});
