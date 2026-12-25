import { buildInitialHospitalForm, parseHospitalCount, projectHospitalAvailability } from './hospitalModalModel';

describe('hospital availability means reported capacity, not occupancy', () => {
  test.each([null, undefined, '', ' ', false, -1, 1.2, 'invalid'] )('unknown count %p stays unknown', (value) => {
    expect(parseHospitalCount(value)).toBeNull();
  });
  test('preserves real zero and absent values', () => {
    expect(buildInitialHospitalForm({total_beds: 0, available_beds: null})).toMatchObject({
      total_beds: 0, available_beds: null, icu_beds_available: null,
    });
  });
  test('derives unavailable from valid aggregate counts only', () => {
    expect(projectHospitalAvailability({total_beds: 12, available_beds: 4})).toEqual({
      total: 12, available: 4, unavailable: 8, availablePercent: 33, inconsistent: false,
    });
    expect(projectHospitalAvailability({total_beds: 12, available_beds: null})).toMatchObject({unavailable: null, availablePercent: null});
    expect(projectHospitalAvailability({total_beds: 12, available_beds: 13})).toMatchObject({unavailable: null, availablePercent: null, inconsistent: true});
    expect(projectHospitalAvailability({total_beds: 0, available_beds: 0})).toMatchObject({unavailable: 0, availablePercent: null});
  });
});
