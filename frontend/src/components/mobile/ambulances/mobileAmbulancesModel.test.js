import {
  buildMobileFleetFilterSignature,
  getMobileAmbulanceAvailabilityLabel,
  getMobileAmbulanceDetailModel,
  getMobileAmbulanceRowModel,
  getMobileFleetScopeCount,
  getMobileFleetTotals,
  getMobileFleetKpis,
  getMobileFleetGrouping,
  fleetRowStationMeta,
  hasMobileFleetFilters,
} from './mobileAmbulancesModel';

describe('mobile ambulances model characterization', () => {
  const rows = [
    { id: 'a1', call_sign: 'Alpha 1', status: 'available', vehicle_number: 'V-1' },
    { id: 'a2', call_sign: 'Alpha 2', status: 'en_route', license_plate: 'L-2', eta: '8 min' },
    { id: 'a3', call_sign: 'Alpha 3', status: 'on_trip' },
    { id: 'a4', call_sign: 'Alpha 4', status: 'maintenance' },
  ];

  it('uses route-owned exact totals and valid active status fallbacks', () => {
    expect(getMobileFleetTotals({ total: 20, available: 8 }, rows)).toEqual({
      all: 20,
      available: 8,
      onRoute: 1,
      busy: 2,
      maintenance: 1, returning:0, offline:0, pendingApproval:0,
    });
  });

  it('does not count missing status as reported available or call it ready',()=>{
    const total=getMobileFleetTotals(null,[rows[0],{id:'missing'},{id:'empty',status:''}]);
    expect(total.available).toBe(1);
    expect(getMobileFleetKpis(total).find(kpi=>kpi.id==='available').label).toBe('Available');
    expect(getMobileAmbulanceRowModel({id:'missing'}).availabilityLabel).toBe('Not reported');
  });
  it('keeps the active KPI heading count scoped to the selected chip', () => {
    const totals = { all: 20, available: 8, onRoute: 3, busy: 4 };
    expect(getMobileFleetScopeCount(totals, 'on_route')).toBe(3);
    expect(getMobileFleetScopeCount(totals, 'busy')).toBe(4);
    expect(getMobileFleetScopeCount(totals, 'unknown')).toBe(20); expect(getMobileFleetScopeCount({...totals,offline:2},'offline')).toBe(2); expect(getMobileFleetKpis(totals)).toHaveLength(8);
  });

  it('preserves the committed filter axis and scope signature', () => {
    const filters = { search: 'alpha', station: 'hospital-1', created_at: { start: '2026-07-01' } };
    expect(hasMobileFleetFilters(filters)).toBe(true);
    expect(JSON.parse(buildMobileFleetFilterSignature(filters, 'available'))).toEqual({
      search: 'alpha',
      type: null,
      station: 'hospital-1',
      status: null,
      date: { start: '2026-07-01' },
      kpi: 'available',
    });
  });

  it('uses exact filtered count even if it is zero, and resets by status or hospital', () => {
    expect(getMobileFleetScopeCount({all: 20, available: 8}, 'available', 0)).toBe(0);
    expect(getMobileFleetScopeCount({all: 20, available: 8}, 'all', 2)).toBe(2);
    expect(hasMobileFleetFilters({status:['offline']})).toBe(true);
    expect(hasMobileFleetFilters({status:[],type:[]})).toBe(false);
    expect(buildMobileFleetFilterSignature({status:['offline'],hospital:'a'}, 'all')).not.toBe(buildMobileFleetFilterSignature({status:['available'],hospital:'b'}, 'all'));
  });

  it('keeps active-run ETA and vehicle evidence in the directory row', () => {
    expect(getMobileAmbulanceRowModel(rows[1])).toMatchObject({
      status: 'en_route',
      title: 'Alpha 2',
      meta: 'Standard \u00b7 L-2',
      time: '8 min',
      availabilityLabel: 'En route',
    });
  });

  it('keeps display identity separate from mutation identity in the detail model', () => {
    const model = getMobileAmbulanceDetailModel({
      ...rows[1],
      display_id: 'AMB-000002',
      station_name: 'Central Hospital',
    });

    expect(model).toMatchObject({
      unitId: 'AMB-000002',
      station: 'Central Hospital',
      vehicleLabel: 'L-2',
      activeRun: true,
    });
    expect(getMobileAmbulanceAvailabilityLabel('maintenance')).toBe('Maintenance');
  });

  it('normalizes mobile type, ETA, and active-call labels without technical leakage', () => {
    const model = getMobileAmbulanceDetailModel({
      ...rows[2],
      type: 'patient_transport',
      eta: '2026-07-19T03:58:00.000Z',
      current_call: '5d1d10d8-52f2-4e45-a108-b59ac70d2123',
      active_call_display_id: 'REQ-123456',
      active_call_status: 'accepted',
    });

    expect(model.typeLabel).toBe('Patient transport');
    expect(model.etaLabel).not.toContain('T03:58');
    expect(model.currentCallLabel).toBe('REQ-123456 \u00b7 Accepted');
  });
});

test('fleet row station metadata omits header duplication and supports explicit station when ungrouped',()=>{
  const rows=['North','North','South','South'].map((station_name,i)=>({id:String(i),station_name,updated_at:new Date().toISOString()}));
  const station=getMobileFleetGrouping(rows);
  expect(station.factorKey).toBe('station');
  station.groups.forEach(group=>group.items.forEach(unit=>expect(fleetRowStationMeta(unit)).toBeNull()));
  const freshness=getMobileFleetGrouping(rows.slice(0,2));
  expect(freshness.factorKey).toBe('freshness');
  expect(fleetRowStationMeta(rows[0])).toBeNull();
  expect(fleetRowStationMeta(rows[0],true)).toBe('North');
  expect(fleetRowStationMeta({},true)).toBe('No station');
});

it('distinguishes vehicle status counts from an unassigned driver and readiness',()=>{
  const unstaffed={id:'new',status:'available',profile_id:null};
  expect(getMobileFleetTotals(null,[unstaffed]).available).toBe(1);
  expect(getMobileAmbulanceRowModel(unstaffed).availabilityLabel).toBe('No driver');
  expect(getMobileAmbulanceRowModel({...unstaffed, status:'offline'}).availabilityLabel).toBe('Offline');
});
