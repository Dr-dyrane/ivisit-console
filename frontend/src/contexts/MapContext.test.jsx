import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MapProvider, useMapContext } from './MapContext';
import { buildRoutePreview, getRequestTracking, projectRequestUnit } from '../components/map/mapViewModel';
import { notifyDemoStateChanged } from '../demo/demoStateChange';

const mockFetchInitialMapData = jest.fn();
const mockSubscribeToEmergencies = jest.fn(() => jest.fn());
const mockSubscribeToAmbulances = jest.fn(() => jest.fn());
const mockSubscribeToHospitals = jest.fn(() => jest.fn());

let mockActorId = 'actor';
jest.mock('./AuthContext', () => ({ useAuth: () => ({ user: { id: mockActorId }, profile: { role: 'admin' } }) }));

jest.mock('react-router-dom', () => ({
  useLocation: () => ({ pathname: '/map' }),
}));

jest.mock('../services/supabaseMapService', () => ({
  supabaseMapService: {
    fetchInitialMapData: (...args) => mockFetchInitialMapData(...args),
    subscribeToEmergencies: (...args) => mockSubscribeToEmergencies(...args),
    subscribeToAmbulances: (...args) => mockSubscribeToAmbulances(...args),
    subscribeToHospitals: (...args) => mockSubscribeToHospitals(...args),
  },
}));

jest.mock('sonner', () => ({
  toast: { info: jest.fn() },
}));

const sourceState = {
  emergencies: { ready: true, partial: false, limit: 100 },
  ambulances: { ready: true, partial: false, limit: 1000 },
  hospitals: { ready: true, partial: false, limit: 1000 },
};

const mapPayload = (emergencies) => ({
  emergencies,
  ambulances: [],
  hospitals: [],
  sourceState,
});

describe('MapContext selected marker', () => {
  let container;
  let latest;
  let root;

  const Probe = () => {
    latest = useMapContext();
    return null;
  };

  beforeEach(() => {
    mockActorId = 'actor';
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.clearAllMocks();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });

  it('discards older responses when overlapping refreshes resolve out of order', async () => {
    mockFetchInitialMapData.mockResolvedValueOnce(mapPayload([]));
    await act(async () => { root.render(<MapProvider><Probe /></MapProvider>); });
    let resolveOlder;
    mockFetchInitialMapData.mockImplementationOnce(() => new Promise(resolve => { resolveOlder = resolve; }));
    act(() => { latest.refresh(); });
    mockFetchInitialMapData.mockResolvedValueOnce(mapPayload([{ id: 'current' }]));
    await act(async () => { await latest.refresh(); });
    await act(async () => { resolveOlder(mapPayload([{ id: 'outdated' }])); });
    expect(latest.mapData.emergencyRequests).toEqual([{ id: 'current' }]);
  });

  it('does not display earlier actor data after scope changes', async () => {
    mockFetchInitialMapData.mockResolvedValueOnce(mapPayload([{ id: 'actor-private' }]));
    await act(async () => { root.render(<MapProvider><Probe /></MapProvider>); });
    expect(latest.mapData.emergencyRequests).toHaveLength(1);
    mockActorId = 'new-actor';
    mockFetchInitialMapData.mockImplementationOnce(() => new Promise(() => {}));
    await act(async () => { root.render(<MapProvider><Probe /></MapProvider>); });
    expect(latest.mapData.emergencyRequests).toEqual([]);
    expect(latest.mapData.loading).toBe(true);
  });

  it('retains marker identity and resolves its record from each refreshed map collection', async () => {
    const openingRecord = { id: 'request-1', status: 'pending_approval' };
    mockFetchInitialMapData.mockResolvedValueOnce(mapPayload([openingRecord]));

    await act(async () => {
      root.render(
        <MapProvider>
          <Probe />
        </MapProvider>
      );
      await Promise.resolve();
    });

    act(() => {
      latest.setSelectedMarker({
        type: 'emergency',
        data: { ...openingRecord, status: 'completed' },
      });
    });

    expect(latest.mapData.selectedMarker.data).toBe(openingRecord);
    expect(latest.mapData.selectedMarker.data.status).toBe('pending_approval');

    const refreshedRecord = { ...openingRecord, status: 'cancelled' };
    mockFetchInitialMapData.mockResolvedValueOnce(mapPayload([refreshedRecord]));
    await act(async () => {
      await latest.refresh();
    });

    expect(latest.mapData.selectedMarker.type).toBe('emergency');
    expect(latest.mapData.selectedMarker.data).toBe(refreshedRecord);
    expect(latest.mapData.selectedMarker.data.status).toBe('cancelled');

    mockFetchInitialMapData.mockResolvedValueOnce(mapPayload([]));
    await act(async () => {
      await latest.refresh();
    });

    expect(latest.mapData.selectedMarker).toBeNull();
  });
  it('returns from a related request to the scoped facility, but explicit reset clears the stack',async()=>{
    const request={id:'r',hospital_id:'h'};
    const hospital={id:'h',name:'Facility'};
    mockFetchInitialMapData.mockResolvedValueOnce({...mapPayload([request]),hospitals:[hospital]});
    await act(async()=>{root.render(<MapProvider><Probe/></MapProvider>);});
    act(()=>latest.setSelectedMarker({type:'hospital',data:hospital}));
    act(()=>latest.setSelectedMarker({type:'emergency',data:request}));
    act(()=>latest.closeSelectedMarker());
    expect(latest.mapData.selectedMarker.data).toBe(hospital);
    act(()=>latest.setSelectedMarker({type:'emergency',data:request}));
    act(()=>latest.setSelectedMarker(null));
    act(()=>latest.closeSelectedMarker());
    expect(latest.mapData.selectedMarker).toBeNull();
  });

  it('replays request-owned telemetry through subscription refresh, arrival and scope revocation', async () => {
    jest.useFakeTimers();
    const start = Date.parse('2026-12-27T19:00:00Z');
    jest.setSystemTime(start + 1000);
    const unit = { id: 'assigned-unit', lat: 1, lng: 2, current_call: 'request' };
    const unrelated = { id: 'unrelated-unit', lat: 6, lng: 7, current_call: 'other' };
    const facility = { id: 'facility', lat: 3, lng: 4 };
    const request = {
      id: 'request', hospital_id: facility.id, ambulance_id: unit.id,
      status: 'accepted', service_type: 'ambulance', lat: 2, lng: 3,
      responder_location: { coordinates: [2.1, 1.1] },
      responder_location_received_at: new Date(start).toISOString(),
      responder_telemetry_lease_expires_at: new Date(start + 45000).toISOString(),
    };
    const payload = (row) => ({ ...mapPayload(row ? [row] : []), ambulances: [unit, unrelated], hospitals: [facility] });
    let backendRow = request;
    mockFetchInitialMapData.mockImplementation(async () => payload(backendRow));
    const emit = async () => {
      const onChange = mockSubscribeToEmergencies.mock.calls.at(-1)[0];
      await act(async () => { onChange('UPDATE', backendRow, {}); jest.advanceTimersByTime(251); });
    };
    try {
      await act(async () => { root.render(<MapProvider><Probe /></MapProvider>); });
      act(() => latest.setSelectedMarker({ type: 'emergency', data: request }));
      const selected = () => latest.mapData.selectedMarker?.data;
      expect(getRequestTracking(selected()).state).toBe('live');
      expect(projectRequestUnit(selected(), unrelated)).toBe(unrelated);
      backendRow = { ...request, responder_location: { coordinates: [2.2, 1.2] }, responder_heading: 90 };
      await emit();
      expect(projectRequestUnit(selected(), unit)).toMatchObject({ lat: 1.2, lng: 2.2, heading: 90 });
      expect(buildRoutePreview({ emergency: selected(), ambulances: [unit, unrelated], hospitals: [facility] })[0].positions)
        .toEqual([[1.2, 2.2], [2, 3]]);
      jest.setSystemTime(start + 46000);
      expect(getRequestTracking(selected()).state).toBe('delayed');
      jest.setSystemTime(start + 121000);
      expect(getRequestTracking(selected()).state).toBe('lost');
      backendRow = { ...backendRow, status: 'arrived', patient_acknowledged_arrival_at: new Date().toISOString(),
        responder_location_received_at: new Date().toISOString(), responder_telemetry_lease_expires_at: new Date(Date.now()+45000).toISOString() };
      await emit();
      expect(getRequestTracking(selected()).state).toBe('live');
      expect(buildRoutePreview({ emergency: selected(), ambulances: [unit, unrelated], hospitals: [facility] }))
        .toMatchObject([{kind:'pickup',state:'pickup_complete'}, { kind: 'destination', positions: [[1.2, 2.2], [3, 4]] }]);
      backendRow = { ...backendRow, status: 'completed' };
      await emit();
      expect(getRequestTracking(selected()).state).toBe('last_known');
      expect(buildRoutePreview({ emergency: selected(), ambulances: [unit], hospitals: [facility] })).toMatchObject([{kind:'pickup',state:'completed',routable:false},{kind:'destination',state:'completed',routable:false}]);
      // New scope must not retain any selected or previously loaded request.
      backendRow = null;
      mockActorId = 'foreign-actor';
      await act(async () => { root.render(<MapProvider><Probe /></MapProvider>); });
      expect(latest.mapData.emergencyRequests).toEqual([]);
      expect(latest.mapData.selectedMarker).toBeNull();
    } finally { jest.useRealTimers(); }
  });

  it('refreshes the selected map record when isolated Demo advances without Realtime', async () => {
    jest.useFakeTimers();
    const opening = { id: 'request', service_type: 'ambulance', status: 'arrived' };
    mockFetchInitialMapData.mockResolvedValueOnce(mapPayload([opening]));
    try {
      await act(async () => { root.render(<MapProvider><Probe /></MapProvider>); });
      act(() => latest.setSelectedMarker({ type: 'emergency', data: opening }));
      const completed = { ...opening, status: 'completed' };
      mockFetchInitialMapData.mockResolvedValueOnce(mapPayload([completed]));
      await act(async () => { notifyDemoStateChanged(); jest.advanceTimersByTime(251); });
      expect(latest.mapData.selectedMarker.data).toBe(completed);
      const before = mockFetchInitialMapData.mock.calls.length;
      act(() => root.unmount());
      await act(async () => { notifyDemoStateChanged(); jest.advanceTimersByTime(251); });
      expect(mockFetchInitialMapData.mock.calls.length).toBe(before);
      root = createRoot(container);
    } finally { jest.useRealTimers(); }
  });

});
