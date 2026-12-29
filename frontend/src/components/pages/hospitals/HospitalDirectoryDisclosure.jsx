import { SearchAddContext } from '../../console/DirectoryAdd';
import React, { useId, useRef, useState } from 'react';
import { Search, ChevronUp } from 'lucide-react';
import { SignalEyebrow, COMPACT_DISPLAY_HEADLINE } from '../../console/SignalPanel';
import './hospitalDirectoryDisclosure.css';
import { ExpressiveNumber } from '../../console/ExpressiveNumber';

// One area, two states. Both layers contribute to grid sizing; only the visible
// one can be interacted with. Keeping the controls mounted preserves search drafts.
export function HospitalDirectoryDisclosure({headline, lead, toneClass, hasFilter, onSignalActivate, addControl = null, children, capacitySummary}) {
  const [expanded,setExpanded]=useState(false);
  const controlsId=useId();
  const toggleRef=useRef(null);
  const active=Boolean(hasFilter);
  const showControls=()=>setExpanded(true);
  const handleSignal=onSignalActivate?()=>{showControls();onSignalActivate();}:undefined;
  const parts=/^(\d+) (of \d+ facilit(?:y|ies) (?:marked )?available)$/.exec(headline);
  const tone=parts?Number(parts[1])===0?'danger':'success':'muted';
  return (
    <section data-hospital-directory-disclosure data-expanded={expanded} onKeyDown={event=>{
      if(event.key==='Escape'&&expanded&&!event.defaultPrevented){
        event.preventDefault();setExpanded(false);toggleRef.current?.focus();
      }
    }}>
      <div className="hospital-disclosure-chrome" data-hospital-tone={lead.tone==='clear'?'success':lead.tone}>
        <SignalEyebrow quiet marker="dot" label={lead.label} className={`hospital-signal-eyebrow inline-flex items-center gap-2 text-xs font-semibold ${toneClass||''}`} onActivate={handleSignal} actionLabel="Show matching hospitals" />
        <div className="flex shrink-0 items-center gap-2">
          <button ref={toggleRef} type="button" className="hospital-disclosure-toggle surface-control rounded-pill focus-visible:ring-2 focus-visible:ring-current" aria-expanded={expanded} aria-controls={controlsId} onClick={()=>setExpanded(value=>!value)} aria-label={expanded?'Hide search and filters':'Show search and filters'}>
            {active&&<span className="hospital-disclosure-active" aria-label="Filters active"/>}
            {expanded?<ChevronUp size={16} aria-hidden="true"/>:<Search size={16} aria-hidden="true"/>}
            <span>{expanded?'Done':'Find'}</span>
          </button>
          {!expanded && addControl}
        </div>
      </div>
      <div className="hospital-disclosure-stage">
        <div className="hospital-disclosure-layer hospital-summary-layer" aria-hidden={expanded} inert={expanded?true:undefined} data-visible={!expanded}>
          <h1 className={`hospital-expressive-heading ${COMPACT_DISPLAY_HEADLINE}`} data-hospital-tone={tone} aria-label={headline}>
            {parts?<><ExpressiveNumber className="hospital-expressive-number" data-count-digits={parts[1].length} value={parts[1]}/><span className="hospital-expressive-label">{parts[2]}</span></>:<span className="hospital-expressive-label hospital-expressive-solo">{headline}</span>}
          </h1>
          {active&&<span className="hospital-active-caption">Filtered view</span>}
        </div>
        <div id={controlsId} className="hospital-disclosure-layer hospital-tools-layer" aria-hidden={!expanded} inert={!expanded?true:undefined} data-visible={expanded}>
          <h1 className="hospital-compact-heading">{headline}</h1>
          {capacitySummary}
          <SearchAddContext.Provider value={expanded ? addControl : null}>{children}</SearchAddContext.Provider>
        </div>
      </div>
    </section>
  );
}
