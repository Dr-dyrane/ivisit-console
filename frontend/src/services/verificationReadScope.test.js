import { verificationReadScope, canReadProviderApprovals, applyVerificationReadScope, verifiedCount, verificationDateBounds } from './verificationReadScope';

const recorder = () => {
  const calls = [];
  const query = {};
  for (const method of ['eq', 'or', 'gte', 'lt']) query[method] = (...args) => { calls.push([method, ...args]); return query; };
  return { calls, query };
};
describe('approval scope and exact count projection', () => {
  test('scopes org A and org B independently and denies unlinked/downward actors', () => {
    const a = verificationReadScope({ id: 'actor-a', role: 'org_admin', organization_id: 'org-a' });
    const b = verificationReadScope({ id: 'actor-b', role: 'org_admin', organization_id: 'org-b' });
    const qa = recorder(), qb = recorder(), admin = recorder();
    applyVerificationReadScope(qa.query, a);
    applyVerificationReadScope(qb.query, b);
    applyVerificationReadScope(admin.query, verificationReadScope({ id: 'root', role: 'admin' }));
    expect(qa.calls).toEqual([['eq', 'organization_id', 'org-a']]);
    expect(qb.calls).toEqual([['eq', 'organization_id', 'org-b']]);
    expect(admin.calls).toEqual([]);
    expect(canReadProviderApprovals(a)).toBe(false);
    expect(canReadProviderApprovals(verificationReadScope({ id: 'root', role: 'admin' }))).toBe(true);
    expect(verificationReadScope({ id: 'u', role: 'org_admin' })).toBeNull();
    expect(verificationReadScope({ id: 'v', role: 'provider', organization_id: 'org-a' })).toBeNull();
    expect(() => applyVerificationReadScope(qa.query, null)).toThrow('Approval scope unavailable');
  });
  test('same search/type/date predicates can be reused for list and counts', () => {
    const filter = { search: 'Ada, (Reed)%', searchColumns: ['full_name'], providerType: 'driver', createdAt: { start: '2026-12-24', end: '2026-12-25' } };
    const { query, calls } = recorder();
    const scope = verificationReadScope({ id: 'a', role: 'org_admin', organization_id: 'org-a' });
    applyVerificationReadScope(query, scope, filter);
    expect(calls).toEqual([['eq','organization_id','org-a'],['eq','provider_type','driver'],['or','full_name.ilike.%Ada Reed%'],['gte','created_at','2026-12-24T00:00:00.000Z'],['lt','created_at','2026-12-26T00:00:00.000Z']]);
    expect(verificationDateBounds({ start: '2026-02-30' })).toEqual({ start: null, end: null });
  });
  test('zero is not unknown and missing counts stay unknown', () => {
    expect(verifiedCount(0)).toBe(0);
    expect(verifiedCount(null)).toBeNull();
    expect(verifiedCount(undefined)).toBeNull();
    expect(verifiedCount(-1)).toBeNull();
  });
});

test('admin can narrow approval service reads and counts; org admin cannot broaden',()=>{
 const org='12345678-1234-4234-a234-123456789abc',actor={id:'actor',role:'admin'};
 const {query,calls}=recorder();
 applyVerificationReadScope(query,verificationReadScope(actor,org));
 expect(calls).toEqual([['eq','organization_id',org]]);
 expect(()=>verificationReadScope({id:'other',role:'org_admin',organization_id:'aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa'},org)).toThrow();
 expect(()=>verificationReadScope(actor,'bogus')).toThrow();
});
