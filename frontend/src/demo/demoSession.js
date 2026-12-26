import { ASSURANCE_STATUS } from '../contexts/auth/authState';

export const DEMO_SESSION_KEY = 'ivisit.console.isolated-demo.v1';
const MARKER = 'synthetic';

export const isDemoEntryOrigin = (location) =>
  Boolean(location && (
    (location.protocol === 'https:' && location.hostname === 'console.ivisit.ng') ||
    ['127.0.0.1', 'localhost'].includes(location.hostname)
  ));

export const readHostedDemoSession = (location, storage) => {
  if (!isDemoEntryOrigin(location)) return false;
  try { return (storage ?? window.sessionStorage).getItem(DEMO_SESSION_KEY) === MARKER; }
  catch { return false; }
};

// The launch affordance belongs only to the verified platform-admin account.
// A session marker grants access to synthetic data only, never live authority.
export const canLaunchDemo = ({ user, profile, assuranceState, loading } = {}) =>
  !loading && Boolean(user?.id) && profile?.id === user.id && profile?.role === 'admin' &&
  assuranceState?.status === ASSURANCE_STATUS.SATISFIED &&
  assuranceState?.checkedUserId === user.id;

export const enterDemo = (auth, location = window.location, storage) => {
  if (!isDemoEntryOrigin(location) || !canLaunchDemo(auth)) return false;
  try { (storage ?? window.sessionStorage).setItem(DEMO_SESSION_KEY, MARKER); }
  catch { return false; }
  location.replace('/');
  return true;
};

export const exitDemo = (location = window.location, storage) => {
  try { (storage ?? window.sessionStorage).removeItem(DEMO_SESSION_KEY); }
  catch { return false; }
  location.replace('/settings');
  return true;
};
