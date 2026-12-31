import React, {useState} from 'react';
import {useReducedMotion} from 'framer-motion';
import {ActionTooltip} from '../../../components/ui/ActionTooltip';
import {IviMark} from './IviMark';

// Opt in only where Ivi is the dedicated host, never on launcher or clinical rows.
export function IviPresence({size = 64, variant = 'welcome'}) {
  const reducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const label = paused ? 'Resume Ivi heartbeat' : 'Pause Ivi heartbeat';
  const variantClass = variant === 'entry' ? 'entry-heartbeat-control' : 'ivi-presence-welcome';
  if (reducedMotion) return <IviMark size={size} className={variant === 'welcome' ? variantClass : ''}/>;
  return <ActionTooltip label={label}>
    <button type="button" className={'ivi-presence-control '+variantClass}
      data-paused={paused} aria-label={label} onClick={() => setPaused(value => !value)}>
      <IviMark size={size}/>
    </button>
  </ActionTooltip>;
}
