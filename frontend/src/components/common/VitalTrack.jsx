import React, { useLayoutEffect, useRef, useState } from 'react';
import './vitalTrack.css';
import { Check } from 'lucide-react';

/**
 * VitalTrack — the canonical stepped progress track (Trip Summary golden standard,
 * CONSOLE_DESIGN_SYSTEM_FROM_APP.md §9.5). Tells a record's story as a lifecycle:
 * e.g. Scheduled -> Active -> Done. Reusable across any stateful entity (visits,
 * emergencies, verification, onboarding, ...) so the "context" energy is identical
 * everywhere.
 *
 * Canon: borderless, semantic radius, one tone accent; motion is CSS transition only
 * (honors the global prefers-reduced-motion rule in index.css). Content, not chrome —
 * renders on an opaque muted surface, never glass.
 *
 * @param {Array<{key:string,label:string}>} steps  ordered lifecycle steps
 * @param {string} currentKey   key of the active step
 * @param {string} [tone]       CSS color for done/active nodes (default brand red)
 * @param {boolean} [cancelled] render a muted, terminated track (e.g. cancelled)
 * @param {string} [label]      eyebrow label (default "Progress")
 * @param {string} [className]  extra classes on the wrapper
 */
export const VitalTrack = ({
  steps = [],
  currentKey,
  tone = 'hsl(var(--primary))',
  cancelled = false,
  label = 'Progress',
  className = '',
  animateAdvance = false,
  awaiting = false,
}) => {
  const rawIdx = steps.findIndex((s) => s.key === currentKey);
  const idx = rawIdx < 0 ? 0 : rawIdx;
  const accent = cancelled ? 'hsl(var(--muted-foreground))' : tone;
  const muted = 'hsl(var(--muted))';
  const isAwaiting=awaiting && !cancelled && idx<steps.length-1;
  const position=idx+(isAwaiting ? 0.5 : 0);
  const previousIndex=useRef(position);
  const [advance,setAdvance]=useState(null);
  useLayoutEffect(()=>{
    const from=previousIndex.current;
    previousIndex.current=position;
    if(!animateAdvance || cancelled || position<=from){setAdvance(null);return undefined;}
    setAdvance({from,to:position});
    const timer=setTimeout(()=>setAdvance(null),850);
    return ()=>clearTimeout(timer);
  },[position,animateAdvance,cancelled]);
  if (!steps.length) return null;

  return (
    <div className={`rounded-inner bg-muted/22 px-3 py-3 ${className}`} aria-label={label || 'Request progress'}>
      {label && <p className="eyebrow mb-3">{label}</p>}
      <div className="relative flex items-start" data-vital-advancing={advance ? 'true' : undefined}>
        {advance && <span aria-hidden="true" data-vital-travel className="pointer-events-none absolute z-20 rounded-pill"
          style={{'--vital-from':`${(advance.from+.5)/steps.length*100}%`,'--vital-to':`${(advance.to+.5)/steps.length*100}%`,'--vital-accent':accent}}/>}
        {isAwaiting && <span data-vital-awaiting aria-label="Awaiting responder acceptance" role="status" className="absolute z-20 rounded-pill" style={{left:`${(idx+1)/steps.length*100}%`,'--vital-accent':accent}}/>}
        {steps.map((step, i) => {
          const past = (i < idx || (isAwaiting && i===idx)) && !cancelled;
          const current = i === idx && !cancelled && !isAwaiting;
          const future = !past && !current;
          return (
            <div key={step.key} className="relative flex min-w-0 flex-1 flex-col items-center gap-1.5" aria-current={current?'step':undefined}>
              {i > 0 && <span className="absolute top-[15px] right-1/2 h-[2px] w-full transition-colors" style={{background:isAwaiting && i===idx+1? `linear-gradient(to right,color-mix(in srgb, ${accent} 62%, transparent) 50%, ${muted} 50%)`:past||current? `color-mix(in srgb, ${accent} 55%, transparent)`:muted}} aria-hidden="true"/>}
              <span className="relative z-10 flex h-8 items-center justify-center">
                <span data-vital-state={current?'current':past?'past':'future'} data-vital-arriving={current && advance ? 'true' : undefined} className={`relative flex shrink-0 items-center justify-center rounded-pill transition-all duration-500 ${current?'h-8 w-8':past?'h-5 w-5':'h-4 w-4'}`}
                  style={{
                    background:future? 'hsl(var(--muted))' : `radial-gradient(circle at 32% 22%, color-mix(in srgb, ${accent} 45%, white), ${accent} 52%, color-mix(in srgb, ${accent} 80%, black))`,
                    color:'white',
                    boxShadow:current?`0 0 0 3px color-mix(in srgb, ${accent} 16%, transparent), 0 3px 12px color-mix(in srgb, ${accent} 37%, transparent), inset 0 1px 2px #ffffff55`:past?'inset 0 1px 2px #ffffff44':'inset 0 1px 3px #00000015',
                  }}>
                  {past||(current&&i===steps.length-1)?<Check className={current?'h-4 w-4':'h-3 w-3'} strokeWidth={2.5} aria-hidden="true"/>:current?<span className="h-2 w-2 rounded-pill bg-white/90" aria-hidden="true"/>:null}
                </span>
              </span>
              <span className={`text-center text-[10px] leading-tight ${current?'font-semibold':'font-medium text-muted-foreground'}`} style={current?{color:accent}:undefined}>{step.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default VitalTrack;
