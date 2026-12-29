const mockInvoke = jest.fn();
const mockSignInWithOtp = jest.fn();
const mockRpc = jest.fn();
jest.mock('../lib/supabase', () => ({
  demoPreviewEnabled: false,
  supabase: { functions: { invoke: mockInvoke }, auth: { signInWithOtp: mockSignInWithOtp }, rpc: mockRpc },
}));

const original = process.env.REACT_APP_CONSOLE_CREATE_USER;
let activation;
beforeEach(() => {
  process.env.REACT_APP_CONSOLE_CREATE_USER = 'true';
  jest.resetModules();
  jest.clearAllMocks();
  activation = require('./consoleUserActivation');
});
afterAll(() => {
  if (original === undefined) delete process.env.REACT_APP_CONSOLE_CREATE_USER;
  else process.env.REACT_APP_CONSOLE_CREATE_USER = original;
});
test('requires an exact pending receipt from the App-owned endpoint', async () => {
  const body = { email: 'recipient@example.test' };
  mockInvoke.mockResolvedValueOnce({ data: { status: 'pending_verification', accessGranted: false, invitationSent: false } });
  await expect(activation.createPendingConsoleUser(body)).resolves.toBeUndefined();
  expect(mockInvoke).toHaveBeenCalledWith('create-console-user', { body });
  mockInvoke.mockResolvedValueOnce({ data: { status: 'pending_verification', accessGranted: true, invitationSent: false } });
  await expect(activation.createPendingConsoleUser(body)).rejects.toThrow('not confirmed');
});
test('verifies without signup or recovery, and does not disclose an unknown address', async () => {
  mockSignInWithOtp.mockResolvedValueOnce({ error: { status: 400 } });
  await expect(activation.requestConsoleVerification('recipient@example.test')).resolves.toBeUndefined();
  expect(mockSignInWithOtp).toHaveBeenCalledWith({
    email: 'recipient@example.test',
    options: { shouldCreateUser: false, emailRedirectTo: `${window.location.origin}/login` },
  });
  expect(mockRpc).not.toHaveBeenCalled();
  mockSignInWithOtp.mockResolvedValueOnce({ error: { status: 503 } });
  await expect(activation.requestConsoleVerification('recipient@example.test')).rejects.toThrow('later');
});
test('activates only the pending signed-in principal and requires a matching receipt', async () => {
  const marker = { kind: 'console_create_v1' };
  const user = { id: 'recipient', app_metadata: { console_pending_activation: marker } };
  const pending = { id: 'recipient', role: 'patient' };
  await expect(activation.activatePendingConsoleUser({ id: user.id, user_metadata: user.app_metadata }, pending)).resolves.toBe(false);
  await expect(activation.activatePendingConsoleUser(user, { ...pending, role: 'provider' })).resolves.toBe(false);
  expect(mockRpc).not.toHaveBeenCalled();
  mockRpc.mockResolvedValueOnce({ data: { success: true, profileId: user.id } });
  await expect(activation.activatePendingConsoleUser(user, pending)).resolves.toBe(true);
  expect(mockRpc).toHaveBeenCalledWith('activate_created_console_user');
  mockRpc.mockResolvedValueOnce({ data: { success: true, profileId: 'somebody-else' } });
  await expect(activation.activatePendingConsoleUser(user, pending)).rejects.toThrow('not be confirmed');
});
test('release flag defaults off and does not dispatch network calls', async () => {
  delete process.env.REACT_APP_CONSOLE_CREATE_USER;
  jest.resetModules();
  const off = require('./consoleUserActivation');
  await expect(off.createPendingConsoleUser({})).rejects.toThrow('unavailable');
  await expect(off.requestConsoleVerification('recipient@example.test')).rejects.toThrow('unavailable');
  expect(mockInvoke).not.toHaveBeenCalled();
  expect(mockSignInWithOtp).not.toHaveBeenCalled();
});
