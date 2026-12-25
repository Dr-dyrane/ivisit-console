import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { mobileMotion } from '../mobileMotion';
import { useFeedback } from '../../../hooks/useFeedback';

// Keep true link semantics (including browser open-in-new-tab and keyboard).
// Navigation uses the same control press and click acknowledgement as buttons.
const MotionLink = motion.create(Link);
export const TapLink = React.forwardRef(({onClick,children,silent=false,...rest},ref)=>{
  const {triggerFromEvent}=useFeedback({optional:true});
  const reduceMotion=useReducedMotion();
  return <MotionLink ref={ref} data-canon-tap="control"
    whileTap={reduceMotion ? undefined : mobileMotion.press.control}
    onClick={event=>{
      if(!silent && !event.defaultPrevented && (event.button===0 || event.detail===0) && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey)
        triggerFromEvent(event);
      onClick?.(event);
    }} {...rest}>{children}</MotionLink>;
});
TapLink.displayName='TapLink';
