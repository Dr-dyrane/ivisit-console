import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { MapProvider, useMapContext } from './MapContext';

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

});
