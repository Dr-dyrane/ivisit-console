import {
  DEFAULT_MAP_CENTER,
  MAP_VIEW_RADIUS_KM,
  buildRoutePreview,
  getRequestTracking,
  matchesAssignedUnit,
  toMapPoint,
  distanceKm,
  filterMapEntitiesByRadius,
  getMapFocus,
  getMapLensSummary,
  getRadiusBounds,
  resolveMapEntityLocation,
} from './mapViewModel';

describe('map view model', () => {
  it('normalizes real coordinates without simulating missing points', () => {
    expect(resolveMapEntityLocation({ id: 'legacy', latitude: '6.5', longitude: '3.4' }))
      .toEqual(expect.objectContaining({ lat: 6.5, lng: 3.4, isSimulated: false }));
    expect(resolveMapEntityLocation({ id: 'geo', patient_location: { coordinates: [3.5, 6.6] } }))
      .toEqual(expect.objectContaining({ lat: 6.6, lng: 3.5, isSimulated: false }));
    expect(resolveMapEntityLocation({ id: 'ambulance', location: { coordinates: [3.45, 6.55] } }))
      .toEqual(expect.objectContaining({ lat: 6.55, lng: 3.45, isSimulated: false }));
    expect(resolveMapEntityLocation({ id: 'missing' })).toBeNull();
  });

  it('uses the real user point first and keeps fallback focus operational', () => {
    const request = { id: 'request', lat: 6.7, lng: 3.6 };
    expect(getMapFocus({ userLocation: { lat: 6.55, lng: 3.45 }, emergencies: [request] }))
      .toEqual({ coordinates: { lat: 6.55, lng: 3.45 }, source: 'user' });
    expect(getMapFocus({ emergencies: [request] }))
      .toEqual({ coordinates: { lat: 6.7, lng: 3.6 }, source: 'request' });
    expect(getMapFocus()).toEqual({ coordinates: DEFAULT_MAP_CENTER, source: 'default' });
  });

  it('measures only authorized loaded points inside the five kilometre lens', () => {
    const center = { lat: 6.5, lng: 3.4 };
    const near = { lat: 6.52, lng: 3.4 };
    const far = { lat: 6.6, lng: 3.4 };
    const summary = getMapLensSummary({
      center,
      emergencies: [near, far],
      hospitals: [near],
      ambulances: [far],
    });

    expect(MAP_VIEW_RADIUS_KM).toBe(5);
    expect(distanceKm(center, near)).toBeLessThan(5);
    expect(distanceKm(center, far)).toBeGreaterThan(5);
    expect(filterMapEntitiesByRadius([near, far], center)).toEqual([near]);
    expect(summary).toEqual({ radiusKm: 5, requests: 1, hospitals: 1, ambulances: 0 });
  });

  it('labels disabled layers and failed sources instead of reporting false zero', () => {
    const center = { lat: 6.5, lng: 3.4 };
    const summary = getMapLensSummary({ center, emergencies: [center], hospitals: [], ambulances: [center], showLayers: { emergencies: false }, sourceState: { hospitals: { ready: false }, ambulances: { ready: true } } });
    expect(summary).toEqual({ radiusKm: 5, requests: 'Hidden', hospitals: 'N/A', ambulances: 1 });
  });

  it('builds route legs for one active request only', () => {
    const emergency = {
      id: 'request-1',
      status: 'accepted',
      service_type: 'ambulance',
      lat: 6.5,
      lng: 3.4,
      ambulance_id: 'ambulance-1',
      hospital_id: 'hospital-1',
    };
    const routes = buildRoutePreview({
      emergency,
      ambulances: [{ id: 'ambulance-1', lat: 6.51, lng: 3.41 }],
      hospitals: [{ id: 'hospital-1', lat: 6.52, lng: 3.42 }],
      color: '#86100E',
    });

    expect(routes).toHaveLength(2);
    expect(routes.map((route) => route.kind)).toEqual(['pickup', 'destination']);
    expect(buildRoutePreview({ emergency: { ...emergency, status: 'completed' }, hospitals:[{id:'hospital-1',lat:6.52,lng:3.42}] })).toMatchObject([{kind:'destination',state:'completed',routable:false}]);
  });

  it('uses the recorded request destination when the hospital projection is unavailable', () => {
    const routes = buildRoutePreview({
      emergency: {
        id: 'request-2',
        status: 'accepted',
      service_type: 'ambulance',
        lat: 6.5,
        lng: 3.4,
        destination_location: { coordinates: [3.42, 6.52] },
      },
      hospitals: [],
      color: '#86100E',
    });

    expect(routes).toHaveLength(1);
    expect(routes[0]).toMatchObject({
      kind: 'destination',
      positions: [[6.5, 3.4], [6.52, 3.42]],
    });
  });

  it('never matches unassigned or conflicting ambulance IDs', () => {
    expect(matchesAssignedUnit({id:'r'}, {id:'u'})).toBe(false);
    expect(matchesAssignedUnit({ambulance_id:'a', responder_id:'p'}, {id:'b',profile_id:'p'})).toBe(false);
    expect(buildRoutePreview({emergency:{id:'r',service_type:'ambulance',lat:1,lng:2},ambulances:[{id:'u',lat:3,lng:4}]})).toEqual([]);
    expect(toMapPoint({lat:'',lng:2})).toBeNull();
    expect(toMapPoint({lat:91,lng:2})).toBeNull();
    expect(toMapPoint({lat:0,lng:0})).toEqual({lat:0,lng:0});
  });
  it('uses request telemetry, expires the lease and switches origin after acknowledgment', () => {
    const request={id:'r',service_type:'ambulance',status:'arrived',lat:1,lng:2,ambulance_id:'a',
      responder_location:{coordinates:[4,3]},responder_location_received_at:'2026-12-27T19:00:00Z',
      responder_telemetry_lease_expires_at:'2026-12-27T19:00:45Z',patient_acknowledged_arrival_at:'2026-12-27T19:00:01Z',
      destination_location:{coordinates:[6,5]}};
    expect(getRequestTracking(request,Date.parse('2026-12-27T19:00:10Z')).state).toBe('live');
    expect(getRequestTracking(request,Date.parse('2026-12-27T19:00:45Z')).state).toBe('delayed');
    expect(getRequestTracking(request,Date.parse('2026-12-27T19:02:01Z')).state).toBe('lost');
    expect(getRequestTracking({...request,status:'completed'},Date.parse('2026-12-27T19:00:10Z')).state).toBe('last_known');
    expect(buildRoutePreview({emergency:request,ambulances:[{id:'a',lat:8,lng:9}]})).toMatchObject([{kind:'pickup',state:'pickup_complete',routable:false},{kind:'destination',positions:[[3,4],[5,6]]}]);
    expect(buildRoutePreview({emergency:{...request,service_type:'bed'}})).toMatchObject([{kind:'destination',routable:true}]);
  });

  it('returns a stable radius box for both map providers', () => {
    const bounds = getRadiusBounds({ lat: 6.5, lng: 3.4 }, 5);
    expect(bounds.south).toBeLessThan(6.5);
    expect(bounds.north).toBeGreaterThan(6.5);
    expect(bounds.west).toBeLessThan(3.4);
    expect(bounds.east).toBeGreaterThan(3.4);
  });
});

it.each(['pending_approval','accepted','in_progress','arrived','completed','cancelled','payment_declined'])('keeps the known patient/facility connection in %s',status=>{
 const result=buildRoutePreview({emergency:{id:'r',service_type:'bed',status,lat:1,lng:2,hospital_id:'h'},hospitals:[{id:'h',lat:2,lng:3}],color:'#86100e'});
 expect(result).toMatchObject([{kind:'destination',positions:[[1,2],[2,3]],routable:!['completed','cancelled','payment_declined'].includes(status)}]);
});
it('links the selected unit to its recorded station, never a nearby unrelated station',()=>{
 expect(buildRoutePreview({selectedUnit:{id:'u',hospital_id:'h',lat:1,lng:2},hospitals:[{id:'wrong',lat:3,lng:4},{id:'h',lat:2,lng:3}]})).toMatchObject([{kind:'station',routable:true,positions:[[1,2],[2,3]]}]);
});

test('route scope follows assignment and pickup phase, never routine telemetry timestamps',()=>{
  const received=Date.now()-1000;
  const emergency={id:'case',service_type:'ambulance',status:'accepted',current_responder_assignment_id:'first',
    ambulance_id:'unit',lat:6.5,lng:3.4,responder_location:{type:'Point',coordinates:[3.41,6.51]},
    destination_location:{type:'Point',coordinates:[3.42,6.52]},responder_location_received_at:new Date(received).toISOString()};
  const build=change=>buildRoutePreview({emergency:{...emergency,...change}});
  const [pickup,planned]=build({});
  expect(pickup.liveUntil).toBe(received+30000);
  expect(planned.liveUntil).toBe(0);
  expect(build({responder_location_received_at:new Date(received+500).toISOString()})[0].scope).toBe(pickup.scope);
  expect(build({current_responder_assignment_id:'second'})[0].scope).not.toBe(pickup.scope);
  expect(build({patient_acknowledged_arrival_at:new Date(received).toISOString()})[1].scope).not.toBe(planned.scope);
});
