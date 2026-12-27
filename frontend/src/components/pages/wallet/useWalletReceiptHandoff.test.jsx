import React, { useState } from 'react';
import { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MemoryRouter, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { getWalletPaymentById } from '../../../services/walletService';
import { useWalletReceiptHandoff } from './useWalletReceiptHandoff';
jest.mock('../../../services/walletService', () => ({ getWalletPaymentById: jest.fn() }));
jest.mock('sonner', () => ({ toast: { info: jest.fn(), error: jest.fn() } }));
const first = '11111111-1111-4111-8111-111111111111';
const second = '22222222-2222-4222-8222-222222222222';
let root, host, navigate;
function View({ allowed = true, actorId = 'actor' }) {
  navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('ledger');
  const [payment, setSelectedPayment] = useState(null);
  useWalletReceiptHandoff({ actorId, allowed, setActiveTab, setSelectedPayment });
  return <div>{activeTab}:{payment?.id || 'none'}</div>;
}
const route = id => '/wallet?tab=payments&id=' + id + '&receipt=1';
const render = async (entry, props = {}) => {
  await act(async () => root.render(<MemoryRouter initialEntries={[entry]} future={{ v7_startTransition:true, v7_relativeSplatPath:true }}><View {...props}/></MemoryRouter>));
};
beforeEach(() => { jest.clearAllMocks(); globalThis.IS_REACT_ACT_ENVIRONMENT = true; host = document.createElement('div'); root = createRoot(host); });
afterEach(async () => { await act(async () => root.unmount()); delete globalThis.IS_REACT_ACT_ENVIRONMENT; });
test('receipt hint opens only its exact resolved record and ordinary row focus does not fetch', async () => {
  getWalletPaymentById.mockResolvedValue({ id:first });
  await render(route(first));
  expect(host.textContent).toBe('payments:'+first);
  expect(getWalletPaymentById).toHaveBeenCalledWith(first, 'actor');
  await act(async () => navigate('/wallet?tab=payments&id='+second));
  expect(getWalletPaymentById).toHaveBeenCalledTimes(1);
});
test('unavailable payment never falls back to another record', async () => {
  getWalletPaymentById.mockResolvedValue(null);
  await render(route(first));
  expect(host.textContent).toBe('payments:none');
  expect(toast.info).toHaveBeenCalledWith('This payment is unavailable in your current workspace.');
});
test('late result from previous hint cannot replace latest receipt', async () => {
  let oldResolve;
  getWalletPaymentById.mockImplementation(id => id === first ? new Promise(resolve => { oldResolve=resolve; }) : Promise.resolve({ id:second }));
  await render(route(first));
  await act(async () => navigate(route(second)));
  expect(host.textContent).toBe('payments:'+second);
  await act(async () => oldResolve({ id:first }));
  expect(host.textContent).toBe('payments:'+second);
});
test('denied role does not query', async () => {
  await render(route(first), {allowed:false});
  expect(getWalletPaymentById).not.toHaveBeenCalled();
});
