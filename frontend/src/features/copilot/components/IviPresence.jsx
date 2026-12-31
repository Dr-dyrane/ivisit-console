import React, {useLayoutEffect, useRef, useState} from 'react';
import {useReducedMotion} from 'framer-motion';
import {ActionTooltip} from '../../../components/ui/ActionTooltip';
import {IviMark} from './IviMark';
import {isIviPresenceObscured} from './iviPresenceForeground';

// Opt in only where Ivi is the dedicated host, never on launcher or clinical rows.
export function IviPresence({size = 64, variant = 'welcome', voice}) {
  const reducedMotion = useReducedMotion();
  const [paused, setPaused] = useState(false);
  const [obscured, setObscured] = useState(false);
  const markRef = useRef(null);
  useLayoutEffect(() => {
    if (reducedMotion || !markRef.current) return;
    const node = markRef.current, doc = node.ownerDocument;
    const update = () => setObscured(isIviPresenceObscured(node));
    update();
    const observer = new MutationObserver(update);
    observer.observe(doc.body, {subtree:true, childList:true, attributes:true,
      attributeFilter:['aria-modal','aria-hidden','data-state','hidden','inert','open']});
    doc.addEventListener('visibilitychange',update);
    return () => { observer.disconnect(); doc.removeEventListener('visibilitychange',update); };
  }, [reducedMotion]);
  const label = voice?.label || (paused ? 'Resume Ivi heartbeat' : 'Pause Ivi heartbeat');
  const activate=()=>{if(voice){setPaused(Boolean(voice.enabled));voice.toggle();}else setPaused(value=>!value);};
  const variantClass = variant === 'entry' ? 'entry-heartbeat-control' : 'ivi-presence-welcome';
  if (reducedMotion && !voice) return <IviMark size={size} className={variant === 'welcome' ? variantClass : ''}/>;
  return <ActionTooltip label={label}>
    <button ref={markRef} type="button" className={'ivi-presence-control '+variantClass}
      data-paused={paused||Boolean(reducedMotion)} data-obscured={obscured} aria-label={label} aria-pressed={voice?voice.enabled:undefined} onClick={activate}>
      <IviMark size={size}/>
    </button>
  </ActionTooltip>;
}
