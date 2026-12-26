import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { useMobileEmergencyController } from './useMobileEmergencyController';

jest.mock('../../../hooks/useFeedback', () => ({
  useFeedback: () => ({ triggerFromEvent: jest.fn() }),
}));

jest.mock('../../../hooks/useReverseGeocode', () => ({
  useReverseGeocode: () => ({ place: null }),
}));

jest.mock('../../../utils/visitContextUtils', () => ({ fetchRequestVisitIdentity: jest.fn().mockResolvedValue({ identity: null }) }));

jest.mock('../../../hooks/useEmergencyQuery', () => ({
  useEmergencyRequestQuery: jest.fn(),
}));

import { useEmergencyRequestQuery } from '../../../hooks/useEmergencyQuery';
import { fetchRequestVisitIdentity } from '../../../utils/visitContextUtils';

describe('useMobileEmergencyController selected request', () => {
  let container;
  let latest;
  let root;
  let props;

  const Harness = () => {
    latest = useMobileEmergencyController(props);
    return null;
  };

  const render = (nextProps = {}) => {
    props = { ...props, ...nextProps };
    act(() => root.render(<Harness />));
  };

  beforeEach(() => {
    globalThis.IS_REACT_ACT_ENVIRONMENT = true;
    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
    props = {
      emergencies: [],
      loading: false,
      statistics: null,
      filters: { search: '' },
      setFilters: jest.fn(),
      filterSheetOpen: false,
      analyticsOpen: false,
      hasMore: false,
      onLoadMore: jest.fn(),
      currentPage: 1,
      kpiFilter: 'all',
      selectionEnabled: false,
      selectedIds: [],
      warmingUp: false,
    };
    useEmergencyRequestQuery.mockReturnValue({
      request: null,
      isSuccess: false,
    });
  });

  afterEach(() => {
    act(() => root.unmount());
    container.remove();
    jest.clearAllMocks();
    delete globalThis.IS_REACT_ACT_ENVIRONMENT;
  });

  it('loads only the authorized linked patient and ignores a late photo from another selection', async () => {
    let resolveFirst;
    const first = { id: 'request-1', user_id: 'patient-1' };
    const second = { id: 'request-2', user_id: 'patient-2' };
    fetchRequestVisitIdentity.mockImplementationOnce(() => new Promise(resolve => { resolveFirst = resolve; }))
      .mockResolvedValueOnce({ identity: { patient: { avatar: 'second.jpg' } } });
    render({ emergencies: [first, second] });
    act(() => latest.setActiveRequestId(first.id));
    expect(fetchRequestVisitIdentity).not.toHaveBeenCalled();
    useEmergencyRequestQuery.mockReturnValue({ request: first, isSuccess: true });
    render();
    expect(fetchRequestVisitIdentity).toHaveBeenCalledWith({ request: first });
    useEmergencyRequestQuery.mockReturnValue({ request: second, isSuccess: true });
    await act(async () => latest.setActiveRequestId(second.id));
    expect(latest.identityProjection.patient.avatar).toBe('second.jpg');
    await act(async () => resolveFirst({ identity: { patient: { avatar: 'first.jpg' } } }));
    expect(latest.identityProjection.patient.avatar).toBe('second.jpg');
    useEmergencyRequestQuery.mockReturnValue({ request: null, isSuccess: true });
    render();
    expect(latest.identityProjection).toBeNull();
  });

  it('exposes Mine only for the driver scope and counts only mine there', () => {
    render({ statistics: { total: 9, mine: 2 } });
    expect(latest.kpis.some(kpi => kpi.id === 'mine')).toBe(false);
    render({ includeMine: true, kpiFilter: 'mine' });
    expect(latest.kpis.find(kpi => kpi.id === 'mine').value).toBe(2);
    expect(latest.totalRequests).toBe(2);
    render({ includeMine: false, kpiFilter: 'all' });
    expect(latest.kpis.some(kpi => kpi.id === 'mine')).toBe(false);
  });

  it('retains a scoped selection displaced by a live page reorder, but releases it on deliberate page/filter changes', () => {
    const first = { id: 'request-1', updated_at: '2026-12-25T12:00:00Z' };
    const second = { id: 'request-2', updated_at: '2026-12-26T12:00:00Z' };
    render({ emergencies: [first], listPageScope: 1 });
    act(() => latest.setActiveRequestId(first.id));
    useEmergencyRequestQuery.mockReturnValue({ request: first, isSuccess: true });
    render({ emergencies: [second] });
    expect(latest.requestItems.map(row => row.id)).toEqual([first.id, second.id]);
    expect(latest.followedOutsidePageId).toBe(first.id);
    render({ listPageScope: 2 });
    expect(latest.requestItems.map(row => row.id)).toEqual([second.id]);
    expect(latest.followedOutsidePageId).toBeNull();
  });

  it('does not accumulate an old page while a new filter is loading', () => {
    const first = { id: 'bed-1', service_type: 'bed' };
    const next = { id: 'bed-2', service_type: 'bed' };
    const ride = { id: 'ride-1', service_type: 'ambulance' };
    render({ emergencies: [first] });
    render({ currentPage: 2, emergencies: [next] });
    expect(latest.displayItems.map(row => row.id)).toEqual(['bed-1', 'bed-2']);
    render({ currentPage: 1, kpiFilter: 'ambulance', emergencies: [next], isPlaceholderData: true });
    expect(latest.showSkeleton).toBe(true);
    render({ emergencies: [ride], isPlaceholderData: false });
    expect(latest.displayItems.map(row => row.id)).toEqual(['ride-1']);
  });

  it('retains the selected id while replacing the active record with refreshed truth', () => {
    const openingRecord = {
      id: 'request-1',
      status: 'pending_approval',
      created_at: '2026-07-14T12:00:00.000Z',
    };
    render({ emergencies: [openingRecord] });

    act(() => latest.setActiveRequestId(openingRecord.id));
    expect(latest.activeRequestId).toBe(openingRecord.id);
    expect(latest.activeRequest).toBe(openingRecord);

    const refreshedRecord = { ...openingRecord, status: 'cancelled' };
    render({ emergencies: [refreshedRecord] });

    expect(latest.activeRequestId).toBe(openingRecord.id);
    expect(latest.activeRequest).toBe(refreshedRecord);
    expect(latest.activeRequest.status).toBe('cancelled');

    render({ emergencies: [], loading: true });
    expect(latest.activeRequest).toBe(refreshedRecord);

    render({ emergencies: [], loading: false });
    expect(latest.activeRequestId).toBe(openingRecord.id);
    expect(latest.activeRequest).toBeNull();
  });

  it('tracks server truth for a selected request after its original page becomes inactive', () => {
    const openingRecord = {
      id: 'request-1',
      status: 'pending_approval',
      created_at: '2026-07-14T12:00:00.000Z',
    };
    const pageTwoRecord = {
      id: 'request-2',
      status: 'in_progress',
      created_at: '2026-07-14T11:00:00.000Z',
    };
    render({ emergencies: [openingRecord], currentPage: 1 });

    act(() => latest.setActiveRequestId(openingRecord.id));
    render({ emergencies: [pageTwoRecord], currentPage: 2 });

    expect(latest.activeRequest).toBe(openingRecord);
    expect(latest.displayItems.map((request) => request.id)).toEqual(['request-1', 'request-2']);

    const refreshedRecord = { ...openingRecord, status: 'cancelled' };
    useEmergencyRequestQuery.mockReturnValue({
      request: refreshedRecord,
      isSuccess: true,
    });
    render();

    expect(useEmergencyRequestQuery).toHaveBeenLastCalledWith(openingRecord.id);
    expect(latest.activeRequest).toBe(refreshedRecord);
    expect(latest.displayItems.find((request) => request.id === openingRecord.id)).toBe(refreshedRecord);
    expect(props.emergencies).toEqual([pageTwoRecord]);
  });
  it('follows verified selected status out of pending then active, not a manual scope change', () => {
    const pending = { id: 'request-1', status: 'pending_approval' };
    const ready = { ...pending, status: 'in_progress' };
    const accepted = { ...pending, status: 'accepted' };
    const completed = { ...pending, status: 'completed' };
    const follow = jest.fn();
    render({ emergencies: [pending], kpiFilter: 'pending', onFollowRequestStatus: follow });
    act(() => latest.setActiveRequestId(pending.id));
    useEmergencyRequestQuery.mockReturnValue({ request: pending, isSuccess: true });
    render();
    expect(follow).not.toHaveBeenCalled();
    useEmergencyRequestQuery.mockReturnValue({ request: ready, isSuccess: true });
    render({ emergencies: [] });
    expect(follow).toHaveBeenLastCalledWith({ kpi: 'active', clearStatus: false }, ready);
    render({ kpiFilter: 'active', emergencies: [ready] });
    useEmergencyRequestQuery.mockReturnValue({ request: accepted, isSuccess: true });
    render();
    expect(follow).toHaveBeenCalledTimes(1);
    expect(latest.requestItems[0]).toBe(accepted);
    useEmergencyRequestQuery.mockReturnValue({ request: completed, isSuccess: true });
    render({ emergencies: [] });
    expect(follow).toHaveBeenLastCalledWith({ kpi: 'all', clearStatus: false }, completed);
    render({ kpiFilter: 'all', emergencies: [] });
    expect(latest.activeRequestId).toBe(pending.id);
    expect(latest.requestItems[0]).toBe(completed);
    expect(latest.followedOutsidePageId).toBe(pending.id);
    render({ kpiFilter: 'bed', scopeIntentRevision: 1, emergencies: [] });
    expect(latest.requestItems).toEqual([]);
    expect(latest.followedOutsidePageId).toBeNull();
    expect(follow).toHaveBeenCalledTimes(2);
  });

});
