import { sameAmbulanceQueryScope } from './useAmbulancesQuery';

jest.mock('../services/ambulancesService', () => ({ getAmbulancesPageData: jest.fn() }));

test('keeps the previous snapshot only for a pagination change in the same scope', () => {
  const current = { filters: { status: ['available'], hospital: 'h1' }, limit: 20, offset: 0, kpiFilter: 'all' };
  expect(sameAmbulanceQueryScope(current, { ...current, limit: 40 })).toBe(true);
  expect(sameAmbulanceQueryScope(current, { ...current, filters: { status: ['offline'], hospital: 'h1' } })).toBe(false);
  expect(sameAmbulanceQueryScope(current, { ...current, filters: { status: ['available'], hospital: 'h2' } })).toBe(false);
  expect(sameAmbulanceQueryScope(current, { ...current, kpiFilter: 'active' })).toBe(false);
});
