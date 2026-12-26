import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { useDoctorProfile } from './useDoctorProfile';

const mockFetch = jest.fn();
let mockAuth;
jest.mock('../contexts/AuthContext', () => ({
  useAuth: () => mockAuth,
  ASSURANCE_STATUS: { SATISFIED: 'satisfied' },
}));
jest.mock('../lib/supabase', () => ({ demoPreviewEnabled: false }));
jest.mock('../services/doctorsService', () => ({
  getDoctorByProfileId: (...args) => mockFetch(...args),
}));
jest.mock('sonner', () => ({ toast: { info: jest.fn() } }));

const principal = (id, type = 'doctor', status = 'satisfied', checked = id) => ({
  user: { id }, profile: { id, role: 'provider', provider_type: type },
  isProvider: () => true, assuranceState: { status, checkedUserId: checked },
});
const defer = () => {
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  return { promise, resolve };
};

describe('principal-scoped professional profile read', () => {
  let container, root, view;
  function Harness() {
    view = useDoctorProfile();
    return <output>{view.doctorProfile?.id || '-'}:{String(view.loading)}</output>;
  }
  const render = async (auth) => {
    mockAuth = auth;
    await act(async () => root.render(<Harness/>));
  };
  beforeEach(() => {
    global.IS_REACT_ACT_ENVIRONMENT = true;
    mockFetch.mockReset();
    container = document.createElement('div');
    root = createRoot(container);
  });
  afterEach(async () => {
    await act(async () => root.unmount());
    global.IS_REACT_ACT_ENVIRONMENT = false;
  });
  it('cannot publish an old principal response after switching to a new principal', async () => {
    const a = defer(), b = defer();
    mockFetch.mockImplementation(id => id === 'a' ? a.promise : b.promise);
    await render(principal('a'));
    await render(principal('b'));
    expect(container.textContent).toBe('-:true');
    await act(async () => b.resolve({ id: 'b-record', profile_id: 'b' }));
    expect(container.textContent).toBe('b-record:false');
    await act(async () => a.resolve({ id: 'a-record', profile_id: 'a' }));
    expect(container.textContent).toBe('b-record:false');
  });
  it('clears the record during pending or failed assurance or eligibility downgrade', async () => {
    mockFetch.mockResolvedValue({ id: 'a-record', profile_id: 'a' });
    await render(principal('a'));
    expect(container.textContent).toBe('a-record:false');
    await render(principal('a', 'doctor', 'checking'));
    expect(container.textContent).toBe('-:false');
    await render(principal('a', 'driver'));
    expect(container.textContent).toBe('-:false');
    await render(principal('a', 'doctor', 'satisfied', 'other'));
    expect(container.textContent).toBe('-:false');
    expect(mockFetch).toHaveBeenCalledTimes(1);
  });
  it('clears old data for missing or mismatched rows and ignores obsolete refresh results', async () => {
    const old = defer(), replacement = defer();
    mockFetch.mockResolvedValueOnce({ id: 'a-record', profile_id: 'a' })
      .mockReturnValueOnce(old.promise).mockReturnValueOnce(replacement.promise);
    await render(principal('a'));
    await act(async () => { void view.refresh(); });
    await act(async () => { void view.refresh(); });
    await act(async () => replacement.resolve({ id: 'bad-record', profile_id: 'b' }));
    expect(container.textContent).toBe('-:false');
    await act(async () => old.resolve({ id: 'a-record', profile_id: 'a' }));
    expect(container.textContent).toBe('-:false');
    mockFetch.mockResolvedValueOnce(null);
    await act(async () => view.refresh());
    expect(container.textContent).toBe('-:false');
  });
});
