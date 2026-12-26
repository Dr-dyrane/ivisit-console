import { ASSURANCE_STATUS } from '../contexts/auth/authState';

export const DEMO_SESSION_KEY = 'ivisit.console.isolated-demo.v1';
export const DEMO_TRANSITION_KEY = 'ivisit.console.demo-transition.v1';
const PREFERENCE_PREFIX = 'ivisit.console.demo-reminder.v1:';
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

// A preference is never authority; only the actual verified live principal can launch.
export const canLaunchDemo = ({ user, profile, assuranceState, loading } = {}) =>
  !loading && Boolean(user?.id) && profile?.id === user.id && profile?.role === 'admin' &&
  assuranceState?.status === ASSURANCE_STATUS.SATISFIED &&
  assuranceState?.checkedUserId === user.id;

export const skipsDemoReminder = (auth, storage) => {
  if (!canLaunchDemo(auth)) return false;
  try { return (storage ?? window.localStorage).getItem(PREFERENCE_PREFIX + auth.user.id) === 'yes'; }
  catch { return false; }
};

export const rememberDemoPreference = (auth, storage) => {
  if (!canLaunchDemo(auth)) return false;
  try { (storage ?? window.localStorage).setItem(PREFERENCE_PREFIX + auth.user.id, 'yes'); return true; }
  catch { return false; }
};

// A document-switch failure must not leave a marker for the wrong data client.
const replaceMode = (location, storage, entering) => {
  let previous;
  let target;
  try {
    target = storage ?? window.sessionStorage;
    previous = target.getItem(DEMO_SESSION_KEY);
    if (entering) target.setItem(DEMO_SESSION_KEY, MARKER);
    else target.removeItem(DEMO_SESSION_KEY);
    try { location.replace(entering ? '/' : '/settings'); }
    catch (error) {
      if (previous === null) target.removeItem(DEMO_SESSION_KEY);
      else target.setItem(DEMO_SESSION_KEY, previous);
      return false;
    }
    return true;
  } catch { return false; }
};

export const enterDemo = (auth, location = window.location, storage) =>
  isDemoEntryOrigin(location) && canLaunchDemo(auth) && replaceMode(location, storage, true);

export const exitDemo = (location = window.location, storage) =>
  isDemoEntryOrigin(location) && replaceMode(location, storage, false);
