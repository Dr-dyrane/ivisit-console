import { ASSURANCE_STATUS } from '../contexts/auth/authState';
import { APP_ROUTE_METADATA } from '../app/appRouteMetadata';

export const DEMO_SESSION_KEY = 'ivisit.console.isolated-demo.v1';
export const DEMO_TRANSITION_KEY = 'ivisit.console.demo-transition.v1';
const PREFERENCE_PREFIX = 'ivisit.console.demo-reminder.v1:';
const MARKER = 'synthetic';
const SCOPED_MARKER = 'synthetic:v2:';
// Store only an actual protected workspace pathname, never record IDs, query values,
// hashes or external URLs. Scope and return destination share a single atomic marker.
const RETURN_PATHS = new Set(APP_ROUTE_METADATA.filter(route => !route.public).map(route => route.path));
const safeReturnPath = path => {
  const normalized = typeof path === 'string' && path.length > 1 && path.endsWith('/') ? path.slice(0, -1) : path;
  return RETURN_PATHS.has(normalized) ? normalized : '/';
};
const readScopedMarker = marker => {
  if (!marker?.startsWith(SCOPED_MARKER)) return null;
  const [persona, path, ...extra] = marker.slice(SCOPED_MARKER.length).split(':');
  return { persona: DEMO_PERSONAS.includes(persona) ? persona : 'viewer',
    path: extra.length || !DEMO_PERSONAS.includes(persona) ? '/' : safeReturnPath(path) };
};
const PROVIDER_PERSONAS = ['provider','doctor','driver','paramedic','ambulance','ambulance_service','pharmacy','clinic'];
export const DEMO_PERSONAS = Object.freeze(['admin','org_admin','dispatcher',...PROVIDER_PERSONAS,'sponsor','viewer','patient']);
export const demoPersonaForProfile = profile => {
  if (profile?.role === 'provider') return PROVIDER_PERSONAS.includes(profile.provider_type) ? profile.provider_type : 'provider';
  return ['admin','org_admin','dispatcher','sponsor','viewer','patient'].includes(profile?.role) ? profile.role : null;
};
// Hierarchy represents the operator's synthetic practice scope, never live authorization.
export const demoPersonasForScope = persona => persona === 'admin' ? DEMO_PERSONAS
  : persona === 'org_admin' ? ['org_admin','dispatcher',...PROVIDER_PERSONAS,'viewer']
  : DEMO_PERSONAS.includes(persona) ? [persona] : ['viewer'];

export const isDemoEntryOrigin = (location) =>
  Boolean(location && (
    (location.protocol === 'https:' && location.hostname === 'console.ivisit.ng') ||
    ['127.0.0.1', 'localhost'].includes(location.hostname)
  ));

export const readHostedDemoScope = (location, storage) => {
  if (!isDemoEntryOrigin(location)) return null;
  try {
    const marker = (storage ?? window.sessionStorage).getItem(DEMO_SESSION_KEY);
    // Legacy sessions could only be entered by an authenticated platform admin.
    if (marker === MARKER) return 'admin';
    // Keep malformed recognized markers isolated; never default to live or admin.
    const scoped = readScopedMarker(marker);
    if (scoped) return scoped.persona;
    return null;
  } catch { return null; }
};
export const readHostedDemoSession = (location, storage) => Boolean(readHostedDemoScope(location, storage));

// A preference is never authority; only the actual verified live principal can launch.
export const canLaunchDemo = ({ user, profile, assuranceState, loading } = {}) =>
  !loading && Boolean(user?.id) && profile?.id === user.id && Boolean(demoPersonaForProfile(profile)) &&
  profile.is_active !== false && !profile.staff_departed_at &&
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
const replaceMode = (location, storage, entering, persona) => {
  let previous;
  let target;
  try {
    target = storage ?? window.sessionStorage;
    previous = target.getItem(DEMO_SESSION_KEY);
    if (entering) target.setItem(DEMO_SESSION_KEY, SCOPED_MARKER + persona + ':' + safeReturnPath(location.pathname));
    else target.removeItem(DEMO_SESSION_KEY);
    try { location.replace(entering ? '/' : readScopedMarker(previous)?.path || '/'); }
    catch (error) {
      if (previous === null) target.removeItem(DEMO_SESSION_KEY);
      else target.setItem(DEMO_SESSION_KEY, previous);
      return false;
    }
    return true;
  } catch { return false; }
};

export const enterDemo = (auth, location = window.location, storage) =>
  isDemoEntryOrigin(location) && canLaunchDemo(auth) && replaceMode(location, storage, true, demoPersonaForProfile(auth.profile));

export const exitDemo = (location = window.location, storage) =>
  isDemoEntryOrigin(location) && replaceMode(location, storage, false);
