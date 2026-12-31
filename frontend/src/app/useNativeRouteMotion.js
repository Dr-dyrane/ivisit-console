import {useLayoutEffect, useRef} from 'react';
import {useNavigationType} from 'react-router-dom';
import {nativeSceneArrival,runNativeArrival} from '../components/mobile/nativeInteractionMotion';

// Routes are discrete scenes; scrolling is not navigation. This animation
// never remounts children, projects layout, moves the canvas, or animates
// initial data loading. Root tabs have no directional hierarchy.
export function nativeRouteArrival(previous, next, navigationType, reduced = false) {
  if (!previous || !previous.enabled || !next.enabled || reduced ||
      previous.scope !== next.scope || previous.pathname === next.pathname) return null;
  const back = navigationType === 'POP' && (previous.stack || next.stack);
  const drill = navigationType === 'PUSH' && next.stack;
  const distance = back ? -20 : drill ? 24 : 0;
  return nativeSceneArrival(distance);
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
    return runNativeArrival(view,spec);
  }, [enabled, location.pathname, location.key, stack, scope, navigationType]);
  return scene;
}
