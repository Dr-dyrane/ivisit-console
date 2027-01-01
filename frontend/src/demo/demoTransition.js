import {
  canLaunchDemo, DEMO_SESSION_KEY, DEMO_TRANSITION_KEY, enterDemo, exitDemo,
  isDemoEntryOrigin, rememberDemoPreference,
} from './demoSession';
import {revokeConsolePush} from '../services/consoleWebPush';

const TRANSITION_TIMEOUT_MS = 15000;
const TRANSITION_LABELS = { enter: 'Entering Demo…', exit: 'Returning to live…' };
let pending = false;
let previousFocus = null;

const showTransition = (direction) => {
  const overlay = document.getElementById('console-demo-transition');
  if (!overlay) return;
  previousFocus = document.activeElement;
  overlay.querySelector('[data-demo-transition-label]').textContent = TRANSITION_LABELS[direction];
  overlay.dataset.phase = 'departing';
  overlay.classList.toggle('dark', document.documentElement.classList.contains('dark'));
  overlay.hidden = false;
  document.getElementById('root')?.setAttribute('inert', '');
  overlay.focus({preventScroll:true});
};

const hideTransition = () => {
  const overlay = document.getElementById('console-demo-transition');
  if (overlay) {
    overlay.hidden = true;
    delete overlay.dataset.phase;
    delete overlay.dataset.direction;
  }
  document.getElementById('root')?.removeAttribute('inert');
  if (previousFocus?.isConnected) previousFocus.focus({preventScroll:true});
  previousFocus = null;
};

// Destination only: called after the protected/public route actually commits, not while
// auth or a lazy route is still resolving. Never dismiss the departing document's state.
export const isDemoReturnArrival = () => {
  const overlay = document.getElementById('console-demo-transition');
  return overlay?.dataset.phase === 'arriving' && overlay.dataset.direction === 'exit';
};

export const finishDemoArrival = () => {
  const overlay = document.getElementById('console-demo-transition');
  if (overlay?.dataset.phase !== 'arriving') return;
  hideTransition();
};

export const beginDemoModeTransition = async (direction, { getAuth, remember = false, onFailure } = {}) => {
  if (pending || !TRANSITION_LABELS[direction] || !isDemoEntryOrigin(window.location)) return false;
  const entering = direction === 'enter';
  if (entering && !canLaunchDemo(getAuth?.())) return false;
  // Write the cosmetic arrival receipt before mode mutation. Storage denial keeps the
  // current document/authority untouched and is reported by the initiating control.
  let previousMarker;
  try {
    previousMarker = window.sessionStorage.getItem(DEMO_SESSION_KEY);
    window.sessionStorage.setItem(DEMO_TRANSITION_KEY, JSON.stringify({
      direction, expires: Date.now() + TRANSITION_TIMEOUT_MS,
      dark: document.documentElement.classList.contains('dark'),
    }));
  } catch { return false; }
  pending = true;
  showTransition(direction);
  // Give the pressed/transition state a frame to paint before the mandatory clean reload.
  await new Promise(resolve => setTimeout(resolve, 170));
  const auth = getAuth?.();
  if(entering) await revokeConsolePush().catch(()=>{});
  const accepted = entering ? enterDemo(auth) : exitDemo();
  if (accepted) {
    if (entering && remember) rememberDemoPreference(auth);
    // Browser-cancelled/stalled navigation: this is still the old immutable document.
    // Recover its original marker, feedback and retry affordance rather than hang.
    const recovery = setTimeout(() => {
      try {
        if (previousMarker === null) window.sessionStorage.removeItem(DEMO_SESSION_KEY);
        else window.sessionStorage.setItem(DEMO_SESSION_KEY, previousMarker);
        window.sessionStorage.removeItem(DEMO_TRANSITION_KEY);
      } catch { /* browser storage may have become unavailable */ }
      pending = false;
      hideTransition();
      onFailure?.();
    }, TRANSITION_TIMEOUT_MS);
    window.addEventListener('pagehide', () => clearTimeout(recovery), {once:true});
    return true;
  }
  try { window.sessionStorage.removeItem(DEMO_TRANSITION_KEY); } catch { /* best effort */ }
  pending = false;
  hideTransition();
  return false;
};
