import { getWalletPaymentById } from './pageData';
import { supabase } from '../../lib/supabase';
import { getCurrentUser } from '../authService';
jest.mock('../../lib/supabase', () => ({ supabase: { from: jest.fn() } }));
jest.mock('../authService', () => ({ getCurrentUser: jest.fn() }));
jest.mock('../supabaseHelpers', () => ({ withRetry: fn => fn() }));
const id = '11111111-1111-4111-8111-111111111111';
const org = '22222222-2222-4222-8222-222222222222';
const actor = { id: 'operator', role: 'org_admin', organization_id: org };
const builder = (data, error = null) => {
  const q = { select: jest.fn(), eq: jest.fn(), maybeSingle: jest.fn() };
  q.select.mockReturnValue(q); q.eq.mockReturnValue(q);
  q.maybeSingle.mockResolvedValue({ data, error });
  supabase.from.mockReturnValue(q);
  return q;
};
beforeEach(() => { jest.clearAllMocks(); getCurrentUser.mockResolvedValue(actor); });
test('resolves exact payment under the current organization, normalizes projection', async () => {
  const q = builder({ id, organization_id: org, profiles: [{ first_name: 'Synthetic' }] });
  expect(await getWalletPaymentById(id, actor.id)).toEqual({ id, organization_id: org, user_details: { first_name: 'Synthetic' } });
  expect(q.eq.mock.calls).toEqual([['organization_id', org], ['id', id]]);
});
test.each([null, { ...actor, role: 'patient' }, { ...actor, id: 'other' }, { ...actor, organization_id: null }])('denies unavailable or mismatched scope %p before query', async current => {
  getCurrentUser.mockResolvedValue(current);
  expect(await getWalletPaymentById(id, actor.id)).toBeNull();
  expect(supabase.from).not.toHaveBeenCalled();
});
test('never substitutes nearest or another organization payment', async () => {
  builder({ id, organization_id: 'elsewhere' });
  expect(await getWalletPaymentById(id, actor.id)).toBeNull();
  builder({ id: org, organization_id: org });
  expect(await getWalletPaymentById(id, actor.id)).toBeNull();
});
test('invalid hint is not queried; query failure is explicit', async () => {
  expect(await getWalletPaymentById('invalid', actor.id)).toBeNull();
  expect(supabase.from).not.toHaveBeenCalled();
  builder(null, new Error('unavailable'));
  await expect(getWalletPaymentById(id, actor.id)).rejects.toThrow('unavailable');
});
