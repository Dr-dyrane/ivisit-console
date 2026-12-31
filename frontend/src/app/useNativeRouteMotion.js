import {useLayoutEffect, useRef} from 'react';
import {useNavigationType} from 'react-router-dom';
import {mobileEasing, mobileMotion} from '../components/mobile/mobileMotion';

// Routes are discrete scenes; scrolling is not navigation. This animation
// never remounts children, projects layout, moves the canvas, or animates
// initial data loading. Root tabs have no directional hierarchy.
export function nativeRouteArrival(previous, next, navigationType, reduced = false) {
  if (!previous || !previous.enabled || !next.enabled || reduced ||
      previous.scope !== next.scope || previous.pathname === next.pathname) return null;
  const back = navigationType === 'POP' && (previous.stack || next.stack);
  const drill = navigationType === 'PUSH' && next.stack;
  const distance = back ? -20 : drill ? 24 : 0;
  return {
    frames: [
      {transform: distance ? `translate3d(${distance}px, 0, 0)` : 'none', opacity: distance ? 0.92 : 0.86},
      {transform: 'none', opacity: 1}
    ],
    options: {duration: (distance ? mobileMotion.reveal : mobileMotion.quick).duration * 1000, easing: `cubic-bezier(${mobileEasing.join(',')})`}
  };
}

export function useNativeRouteMotion(enabled, location, stack, scope) {
  const scene = useRef(null);
  const previous = useRef(null);
  const navigationType = useNavigationType();
  useLayoutEffect(() => {
    const next = {enabled, pathname: location.pathname, stack, scope};
    const view = scene.current;
    const reduced = typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const spec = nativeRouteArrival(previous.current, next, navigationType, reduced);
    previous.current = next;
    if (!spec || !view?.animate) return;
    const animation = view.animate(spec.frames, spec.options);
    // A rapid navigation, tab switch, role change, or unmount must cancel
    // the former visual arrival without leaving timing or transform styles.
    const pref = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const onPreference = event => { if (event.matches) animation.cancel(); };
    pref?.addEventListener?.('change', onPreference);
    return () => { pref?.removeEventListener?.('change', onPreference); animation.cancel(); };
  }, [enabled, location.pathname, location.key, stack, scope, navigationType]);
  return scene;
}
