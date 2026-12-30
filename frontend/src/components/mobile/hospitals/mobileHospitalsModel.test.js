import {
  uniqueHospitalRows,
  facilityTypeLabel,
  getActiveHospitalStatusFilter,
  getHospitalScopeCount,
  getMobileHospitalDetailModel,
  getMobileHospitalRowModel,
  getMobileHospitalTotals,
  hasMobileHospitalFilters,
  mapsHref,
} from './mobileHospitalsModel';

describe('mobile hospitals model characterization', () => {
  it('prefers coordinates for maps and keeps address as an encoded fallback', () => {
    expect(mapsHref({ latitude: 6.5, longitude: 3.4, address: 'Ignored' }))
      .toBe('https://maps.google.com/?q=6.5,3.4');
    expect(mapsHref({ latitude: 0, longitude: 0, address: '12 Main Road' }))
      .toBe('https://maps.google.com/?q=12%20Main%20Road');
    expect(facilityTypeLabel({ provider_type: 'specialty_clinic' })).toBe('Specialty clinic');
  });

  it('uses only exact scoped statistics and withholds counts otherwise', () => {
    const rows = [
      { id: 'h1', status: 'available' },
      { id: 'h2', status: 'busy' },
      { id: 'h3', status: 'full' },
    ];

    expect(getMobileHospitalTotals({ exactCounts: true, total: 10, available: 7, busy: 2, full: 1 }, rows))
      .toEqual({ total: 10, available: 7, busy: 2, full: 1 });
    expect(getMobileHospitalTotals(null, rows))
      .toEqual({ total: null, available: null, busy: null, full: null });
  });

  it('renders only the authoritative prefix, including refresh, removal and reordering', () => {
    const rows = Array.from({length: 45}, (_, index) => ({id: 'h' + (index + 1)}));
    expect(uniqueHospitalRows(rows.slice(0,20))).toHaveLength(20);
    expect(uniqueHospitalRows(rows.slice(0,40))).toHaveLength(40);
    expect(uniqueHospitalRows(rows)).toHaveLength(45);
    const refreshed = rows.filter(row => row.id !== 'h2').reverse();
    expect(uniqueHospitalRows(refreshed)).toEqual(refreshed);
    expect(uniqueHospitalRows([...refreshed, {id:'h45', name:'Updated'}])).toHaveLength(44);
    expect(uniqueHospitalRows([...refreshed, {id:'h45', name:'Updated'}])[0]).toEqual({id:'h45', name:'Updated'});
    expect(uniqueHospitalRows([])).toEqual([]);
  });

  it('keeps active KPI scope aligned with heading counts', () => {
    const totals = { total: 12, available: 7, busy: 3, full: 2 };

    expect(getActiveHospitalStatusFilter({ status: ['busy'] })).toBe('busy');
    expect(getActiveHospitalStatusFilter({ status: ['busy', 'full'] })).toBe('all');
    expect(getHospitalScopeCount(totals, 'busy')).toBe(3);
    expect(getHospitalScopeCount(totals, 'all')).toBe(12);
  });

  it('projects list rows from capacity and freshness without fabricated values', () => {
    const row = getMobileHospitalRowModel({
      id: 'h1',
      name: 'Central',
      status: 'available',
      available_beds: 4,
      total_beds: 10,
      address: '12 Main Road',
      verified: true,
      last_availability_update: new Date().toISOString(),
    });

    expect(row).toMatchObject({
      status: 'available',
      title: 'Central',
      meta: '12 Main Road',
      capacityText: '4 of 10 beds',
      verified: true,
    });
    expect(row.freshness).toEqual(expect.any(String));
  });

  it('keeps detail display identity separate from UUID mutation identity', () => {
    const detail = getMobileHospitalDetailModel({
      id: '8a9b7c6d-1234-5678',
      display_id: 'ORG-ABC123',
      status: 'busy',
      available_beds: 2,
      total_beds: 8,
      icu_beds_available: 1,
      emergency_wait_time_minutes: 24,
      ambulances_count: 3,
      emergency_eligible: true,
      booking_eligible: true,
      specialties: ['Cardiology'],
    });

    expect(detail).toMatchObject({
      facilityId: 'ORG-ABC123',
      status: 'busy',
      beds: 2,
      totalBeds: 8,
      icuBeds: 1,
      waitValue: '\u2248 24 min',
      eligibility: 'Emergency \u00b7 Booking',
      specialties: ['Cardiology'],
    });
    expect(hasMobileHospitalFilters({ search: 'central' })).toBe(true);
    expect(hasMobileHospitalFilters({})).toBe(false);
  });
});

test('unconfigured, reported zero and missing capacity stay distinct',()=>{
 expect(getMobileHospitalRowModel({total_beds:0,available_beds:0,updated_at:'2026-12-28T00:00:00Z'})).toMatchObject({capacityText:'No beds configured',availableBeds:null,freshness:null});
 expect(getMobileHospitalRowModel({total_beds:10,available_beds:0})).toMatchObject({capacityText:'0 of 10 beds',availableBeds:0});
 expect(getMobileHospitalRowModel({total_beds:null,available_beds:null})).toMatchObject({capacityText:null,availableBeds:null});
});

test('zero inventory suppresses Full without changing an occupied facility or other reported states', () => {
  const empty = {status:'full', total_beds:0, available_beds:0};
  expect(getMobileHospitalRowModel(empty)).toMatchObject({status:'unknown',capacityText:'No beds configured'});
  expect(getMobileHospitalDetailModel(empty).status).toBe('unknown');
  expect(getMobileHospitalRowModel({...empty,total_beds:12}).status).toBe('full');
  expect(getMobileHospitalRowModel({...empty,status:'busy'}).status).toBe('busy');
});
