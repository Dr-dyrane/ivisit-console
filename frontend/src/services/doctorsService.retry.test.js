/**
 * doctorsService.getDoctors - L1 hardening (withRetry) behavior test.
 *
 * Covers Step S2-5: the primary doctors read is wrapped with withRetry so a
 * transient failure is retried with backoff, while a non-retryable error still
 * throws on the first attempt (behavior preserved).
 *
 * Supabase and auth dependencies are mocked so no real client or env
 * vars are required. The mock query builder is a chainable thenable that yields
 * a queued response per await, and a fresh builder is returned per from() call
 * (matching how withRetry rebuilds the single-use Supabase builder each attempt).
 */

import { getDoctors } from './doctorsService';
import { supabase } from '../lib/supabase';
import { getCurrentUser, applyAuthFilter } from './authService';

jest.mock('../lib/supabase', () => ({
  supabase: { from: jest.fn() },
}));

jest.mock('./authService', () => ({
  getCurrentUser: jest.fn(),
  applyAuthFilter: jest.fn((query) => query),
}));

const BUILDER_METHODS = ['select', 'eq', 'in', 'or', 'gte', 'lte', 'order', 'range'];
let queryCalls;

// Build a chainable, thenable mock query builder. Each await consumes one
// response from the shared FIFO queue.
function makeBuilder(responses) {
  const builder = {};
  BUILDER_METHODS.forEach((method) => {
    builder[method] = jest.fn((...args) => {
      queryCalls.push({ method, args });
      return builder;
    });
  });
  builder.then = (onFulfilled, onRejected) => {
    const response = responses.length
      ? responses.shift()
      : { data: null, error: null, count: 0 };
    return Promise.resolve(response).then(onFulfilled, onRejected);
  };
  return builder;
}

describe('doctorsService.getDoctors withRetry hardening', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    queryCalls = [];
    getCurrentUser.mockResolvedValue({ id: 'user-1', role: 'admin' });
    applyAuthFilter.mockImplementation((query) => query);
  });

  it('retries the primary read after a transient error, then resolves with server truth', async () => {
    const responses = [
      // attempt 1: transient network error -> retryable
      { data: null, error: { message: 'network fetch failed' }, count: null },
      // attempt 2: success
      { data: [{ id: 'doc-1', profile_id: 'prof-1', display_id: 'PRV-000001' }], error: null, count: 1 },
      // getDoctorPageStats: five exact-count reads
      { data: null, error: null, count: 0 },
      { data: null, error: null, count: 0 },
      { data: null, error: null, count: 0 },
      { data: null, error: null, count: 0 },
      { data: null, error: null, count: 0 },
    ];
    supabase.from.mockImplementation(() => makeBuilder(responses));

    const result = await getDoctors({ quiet: true });

    // Resolving with the SECOND response's row proves the transient error was
    // retried rather than thrown.
    expect(result.data).toHaveLength(1);
    expect(result.data[0].id).toBe('doc-1');
    expect(result.data[0].display_id).toBe('PRV-000001');
    expect(result.count).toBe(1);
    // Primary read consumed at least two from() calls (fail + retry).
    expect(supabase.from.mock.calls.length).toBeGreaterThanOrEqual(2);
    expect(queryCalls).toContainEqual({
      method: 'or',
      args: ['is_available.is.null,is_available.eq.true'],
    });
  });

  it('uses a unique secondary order before the requested server range', async () => {
    supabase.from.mockImplementation(() => makeBuilder([{ data: [], count: 45, error: null }]));
    const result = await getDoctors({ quiet: true, sortKey: 'created_at', sortDirection: 'desc', offset: 20, limit: 20 });
    expect(result.count).toBe(45);
    expect(queryCalls.filter(call => ['order', 'range'].includes(call.method))).toEqual([
      { method: 'order', args: ['created_at', { ascending: false }] },
      { method: 'order', args: ['id', { ascending: true }] },
      { method: 'range', args: [20, 39] },
    ]);
  });

  it('does not turn an unavailable directory count into zero', async () => {
    supabase.from.mockImplementation(() => makeBuilder([{ data: [], count: null, error: null }]));
    await expect(getDoctors({ quiet: true })).rejects.toThrow('Staff directory count unavailable');
    expect(supabase.from).toHaveBeenCalledTimes(1);
  });

  it('does not retry a non-retryable RLS error and rejects on the first attempt', async () => {
    const responses = [
      { data: null, error: { code: '42501', message: 'permission denied' }, count: null },
    ];
    supabase.from.mockImplementation(() => makeBuilder(responses));

    await expect(getDoctors({ quiet: true })).rejects.toMatchObject({ code: '42501' });
    // Exactly one primary read attempt; stats reads are never reached.
    expect(supabase.from.mock.calls.length).toBe(1);
  });
});

test('selected organization is an inner facility join predicate on the roster and every exact count',async()=>{
 const org='12345678-1234-4234-a234-123456789abc';
 getCurrentUser.mockResolvedValue({id:'actor',role:'admin'});
 applyAuthFilter.mockImplementation(query=>query);
 queryCalls=[];
 supabase.from.mockImplementation(()=>makeBuilder([{data:[],count:0,error:null}]));
 await getDoctors({organizationId:org,quiet:true});
 expect(queryCalls.filter(c=>c.method==='eq'&&c.args[0]==='hospitals.organization_id')).toEqual(Array(6).fill({method:'eq',args:['hospitals.organization_id',org]}));
 expect(queryCalls.filter(c=>c.method==='select').every(c=>c.args[0].includes('hospitals!inner'))).toBe(true);
 getCurrentUser.mockResolvedValue({id:'other',role:'org_admin',organization_id:'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'});
 await expect(getDoctors({organizationId:org,quiet:true})).rejects.toThrow('Organization unavailable');
});
