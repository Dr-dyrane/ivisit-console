import { resolveScopedRecordHandoff } from './scopedRecordHandoff';

const authorized = { id: 'a', status: 'active' };
it('resolves the current scoped record, never adopting event data', () => {
  expect(resolveScopedRecordHandoff({id:'a', status:'forged'}, [authorized], true)).toBe(authorized);
});
it.each([
  [{id:'other'}, [authorized], true],
  [{id:'a'}, [authorized], false],
  [{id:'a'}, null, true],
  [{id:1}, [authorized], true],
  [null, [authorized], true],
])('rejects absent, denied, unresolved and malformed handoffs', (detail, rows, ready) => {
  expect(resolveScopedRecordHandoff(detail, rows, ready)).toBeNull();
});
