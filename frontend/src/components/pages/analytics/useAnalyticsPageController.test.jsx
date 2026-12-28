import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { useAnalyticsPageController } from './useAnalyticsPageController';
import { getAnalyticsIntakePage } from '../../../services/analyticsService';

jest.mock('../../../services/analyticsService', () => ({
  getAnalyticsIntakePage: jest.fn(),
}));
jest.mock('../../../contexts/AuthContext', () => {
  const yes = () => true;
  const no = () => false;
  return { useAuth: () => ({ hasMinRole: yes, isAdmin: no, isOrgAdmin: yes,
    isProvider: no, isPatient: no, isViewer: no, isSponsor: no, isDriver: no }) };
});
jest.mock('../../../hooks/useBreakpoint', () => ({ useBreakpoint: () => ({ isMobile: true }) }));
jest.mock('../../console/WorkspaceStage', () => ({ useWayfindingNav: () => ({}), routeFeedbackMs: 150 }));
jest.mock('sonner', () => ({ toast: { error: jest.fn(), info: jest.fn() } }));

const request = { id: 'r1', created_at: new Date().toISOString(), status: 'completed' };
const page = (requests = [], overrides = {}) => ({
  requests, requestSample: { complete: true, returnedCount: requests.length, totalCount: requests.length },
  sourceIssues: [], ...overrides,
});
const ranges = () => getAnalyticsIntakePage.mock.calls.map(([args]) => args.timeRange);
let root, container, current;
function Probe() { current = useAnalyticsPageController(); return null; }
const start = async () => act(async () => { root.render(<Probe/>); });
beforeAll(() => { globalThis.IS_REACT_ACT_ENVIRONMENT = true; });
beforeEach(() => {
  getAnalyticsIntakePage.mockReset();
  container = document.createElement('div');
  root = createRoot(container);
});
afterEach(() => act(() => root.unmount()));

test('stops at first confirmed activity and publishes the truthful selected snapshot', async () => {
  getAnalyticsIntakePage.mockResolvedValueOnce(page()).mockResolvedValueOnce(page([request]));
  await start();
  expect(ranges()).toEqual(['7d', '30d']);
  expect(current.state.timeRange).toBe('30d');
  expect(current.state.snapshotTimeRange).toBe('30d');
  expect(current.state.searchingRange).toBeNull();
  expect(current.data.stats.totalEmergencies).toBe(1);
  expect(current.data.requestsByDay.some(row => row.requests > 0)).toBe(true);
});
test('a completely empty search ends at 90 days with a confirmed zero', async () => {
  getAnalyticsIntakePage.mockResolvedValue(page());
  await start();
  expect(ranges()).toEqual(['7d', '30d', '90d']);
  expect(current.state.snapshotTimeRange).toBe('90d');
  expect(current.data.stats.totalEmergencies).toBe(0);
  expect(current.data.sourceReadiness.requests).toBe(true);
});
test.each([
  page([], { requestSample: { complete: false, returnedCount: 0, totalCount: null } }),
  page([], { sourceIssues: [{ source: 'requests', kind: 'denied' }] }),
])('ambiguous or denied source does not expand the window', async (result) => {
  getAnalyticsIntakePage.mockResolvedValue(result);
  await start();
  expect(ranges()).toEqual(['7d']);
  expect(current.state.searchingRange).toBeNull();
});
test('manual choice wins over pending search, and refresh keeps the choice', async () => {
  let finish;
  getAnalyticsIntakePage.mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }))
    .mockResolvedValue(page());
  await start();
  expect(current.state.searchingRange).toBe('7d');
  await act(async () => current.actions.handleTimeRangeChange('30d'));
  await act(async () => finish(page([request])));
  expect(ranges()).toEqual(['7d', '30d']);
  expect(current.state.snapshotTimeRange).toBe('30d');
  expect(current.data.stats.totalEmergencies).toBe(0);
  await act(async () => current.actions.fetchAnalytics());
  expect(ranges()).toEqual(['7d', '30d', '30d']);
});
test('activity in initial seven days needs no wider query', async () => {
  getAnalyticsIntakePage.mockResolvedValue(page([request]));
  await start();
  expect(ranges()).toEqual(['7d']);
  expect(current.state.snapshotTimeRange).toBe('7d');
});
test('activity found in 90 days ends the search without inventing intermediate results', async () => {
  getAnalyticsIntakePage.mockResolvedValueOnce(page()).mockResolvedValueOnce(page())
    .mockResolvedValueOnce(page([request]));
  await start();
  expect(ranges()).toEqual(['7d', '30d', '90d']);
  expect(current.state.timeRange).toBe('90d');
  expect(current.data.stats.totalEmergencies).toBe(1);
});
test('transport failure during expansion does not present an unverified empty result', async () => {
  const error = jest.spyOn(console, 'error').mockImplementation(() => {});
  try {
    getAnalyticsIntakePage.mockResolvedValueOnce(page()).mockRejectedValueOnce(new Error('offline'));
    await start();
    expect(ranges()).toEqual(['7d', '30d']);
    expect(current.state.analyticsLoadError).toBeTruthy();
    expect(current.data.sourceReadiness.requests).toBe(false);
    expect(current.state.searchingRange).toBeNull();
  } finally { error.mockRestore(); }
});
