import {mobileEasing, mobileMotion, mobileSpring} from './mobileMotion';

// One interaction grammar across routes, entry questions and compact sheets.
// The maintained Atlas canvas and action chrome never animate with the scene.
export function nativeSceneArrival(distance = 0) {
  return {
    frames: [
      {transform: distance ? `translate3d(${distance}px, 0, 0)` : 'none', opacity: distance ? 0.92 : 0.86},
      {transform: 'none', opacity: 1}
    ],
    options: {duration:(distance ? mobileMotion.reveal : mobileMotion.quick).duration * 1000,easing:`cubic-bezier(${mobileEasing.join(',')})`}
  };
}

export function runNativeArrival(element, spec) {
  const query = typeof window.matchMedia === 'function' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  if (!spec || query?.matches || !element?.animate) return undefined;
  const animation=element.animate(spec.frames,spec.options);
  const change=event=>{if(event.matches)animation.cancel();};
  query?.addEventListener?.('change',change);
  return ()=>{query?.removeEventListener?.('change',change);animation.cancel();};
}

// Exiting a question should not keep stale fields focusable for another full
// transition. Keep the established anchor and use a very short outgoing fade.
export function nativeEntryVariants(reduced = false) {
  const direction = value=>value < 0 ? -1 : 1;
  const distance = reduced ? 0 : 18;
  return {
    enter: value=>({x:distance*direction(value),opacity:reduced?1:0.92}),
    center:{x:0,opacity:1,transition:reduced?{duration:0}:mobileMotion.reveal},
    exit:value=>({x:-distance*direction(value)/2,opacity:reduced?1:0,transition:{duration:reduced?0:0.07,ease:mobileEasing}})
  };
}

// Only a deliberate downward release on a dedicated grab affordance may
// dismiss a compact sheet. A short fling or vertical body scroll cannot.
export function shouldDismissNativeSheet(offset, velocity) {
  return offset > 120 || (offset > 35 && velocity > 700);
}
export const nativeSheetSettle={bounceStiffness:mobileSpring.stiffness,bounceDamping:mobileSpring.damping};
