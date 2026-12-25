// Mobile canon kit - tap primitives. Press ladder (canon, mobileMotion commit
// 1d899ecc): controls 0.96, cards/rows 0.988; haptic/burst feedback baked so a
// page can never ship a silent or spring-less press.
import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { mobileMotion } from '../mobileMotion';
import { useFeedback } from '../../../hooks/useFeedback';
import { FEEDBACK_TYPES } from '../../../contexts/FeedbackContext';

const NO_TAP_HIGHLIGHT = { WebkitTapHighlightColor: 'transparent' };

// Control press (chips, icon triggers, CTAs): scale 0.96; feedback fires on click.
export const TapButton = React.forwardRef(({
  feedbackVariant = FEEDBACK_TYPES.CLICK,
  feedbackColor,
  haptic = true,
  sound = true,
  silent = false,
  onClick,
  className = '',
  style,
  children,
  ...rest
}, ref) => {
  const { triggerFromEvent } = useFeedback({optional:true});
  const reduceMotion = useReducedMotion();

  return (
    <motion.button
      ref={ref}
      type="button"
      data-canon-tap="control"
      whileTap={reduceMotion ? undefined : mobileMotion.press.control}
      onClick={(event) => {
        if (!silent) {
          triggerFromEvent(event, {
            variant: feedbackVariant,
            ...(feedbackColor ? { color: feedbackColor } : {}),
            haptic,
            sound,
          });
        }
        onClick?.(event);
      }}
      className={className}
      style={{ ...NO_TAP_HIGHLIGHT, ...style }}
      {...rest}
    >
      {children}
    </motion.button>
  );
});
TapButton.displayName = 'TapButton';

// Card/row press: scale 0.988 + layout="position" (replace-in-place canon);
// feedback fires on pointerdown (the row idiom - acknowledgement before the sheet).
export const TapCard = React.forwardRef(({
  feedbackVariant = FEEDBACK_TYPES.CLICK,
  feedbackColor,
  haptic = true,
  sound = true,
  silent = false,
  onPointerDown,
  onClick,
  className = '',
  style,
  children,
  ...rest
}, ref) => {
  const { triggerFromEvent } = useFeedback({optional:true});
  const reduceMotion = useReducedMotion();

  return (
    <motion.button
      ref={ref}
      type="button"
      layout={reduceMotion ? false : "position"}
      data-canon-tap="card"
      whileTap={reduceMotion ? undefined : mobileMotion.press.card}
      onPointerDown={(event) => {
        if (!silent && event.button===0 && event.isPrimary!==false) {
          triggerFromEvent(event, {
            variant: feedbackVariant,
            ...(feedbackColor ? { color: feedbackColor } : {}),
            haptic,
            sound,
          });
        }
        onPointerDown?.(event);
      }}
      onClick={(event)=>{
        // Keyboard/assistive activation has no pointerdown. A real pointer
        // already acknowledged the press, so do not send a second burst.
        if (!silent && event.detail===0) triggerFromEvent(event,{variant:feedbackVariant,...(feedbackColor?{color:feedbackColor}:{}),haptic,sound});
        onClick?.(event);
      }}
      className={className}
      style={{ ...NO_TAP_HIGHLIGHT, ...style }}
      {...rest}
    >
      {children}
    </motion.button>
  );
});
TapCard.displayName = 'TapCard';
