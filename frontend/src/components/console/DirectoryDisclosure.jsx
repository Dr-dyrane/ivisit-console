import React, { useId, useRef, useState } from 'react';
import { Search, ChevronUp } from 'lucide-react';
import { SignalEyebrow, COMPACT_DISPLAY_HEADLINE } from './SignalPanel';
import { ExpressiveNumber } from './ExpressiveNumber';
import '../pages/hospitals/hospitalDirectoryDisclosure.css';
import './directoryDisclosure.css';

// Hospital v1.0.60 is the visual reference; the domain remains the sole owner
// of its headline, counts, state, callbacks and controls. Never synthesize a count.
export function DirectoryDisclosure({
  headline, lead, hasFilter, onSignalActivate, actionLabel = 'Show matching records',
  children, capacitySummary, subhead, className = '',
}) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const toggle = useRef(null);
  const title = typeof headline === 'string' ? headline : lead?.headline || '';
  const tone = lead?.tone === 'clear' ? 'success' : lead?.tone || 'muted';
  // Only an actual leading number supplied by the domain's current model.
  // Preserve the whole string on unknown, unavailable, currency or other prose.
  const parts = /^(\d[\d,]*)\s+(.+)$/.exec(title);
  const activate = onSignalActivate ? () => { setExpanded(true); onSignalActivate(); } : undefined;
  const guidance = subhead ?? lead?.subhead;
  return (
    <section data-directory-disclosure data-expanded={expanded} className={className}
      onKeyDown={event => {
        if (event.key === 'Escape' && expanded && !event.defaultPrevented) {
          event.preventDefault(); setExpanded(false); toggle.current?.focus();
        }
      }}>
      <div className="hospital-disclosure-chrome" data-hospital-tone={tone}>
        <SignalEyebrow quiet marker="dot" label={lead?.label || 'Directory'}
          className="hospital-signal-eyebrow inline-flex items-center gap-2 text-xs font-semibold"
          onActivate={activate} actionLabel={actionLabel}/>
        <button ref={toggle} type="button" className="hospital-disclosure-toggle surface-control rounded-pill focus-visible:ring-2 focus-visible:ring-current"
          aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(v => !v)}
          aria-label={expanded ? 'Hide search and filters' : 'Show search and filters'}>
          {hasFilter && <span className="hospital-disclosure-active" aria-label="Filters active"/>}
          {expanded ? <ChevronUp size={16} aria-hidden="true"/> : <Search size={16} aria-hidden="true"/>}
          <span>{expanded ? 'Done' : 'Find'}</span>
        </button>
      </div>
      <div className="hospital-disclosure-stage">
        <div className="hospital-disclosure-layer hospital-summary-layer" aria-hidden={expanded} inert={expanded ? true : undefined} data-visible={!expanded}>
          <h1 className={`hospital-expressive-heading ${COMPACT_DISPLAY_HEADLINE}`} data-hospital-tone={tone} aria-label={title}>
            {parts ? <><ExpressiveNumber className="hospital-expressive-number" data-count-digits={parts[1].length} value={parts[1]}/>
              <span className="hospital-expressive-label">{parts[2]}</span></> :
              <span className="hospital-expressive-label hospital-expressive-solo">{title}</span>}
          </h1>
          {guidance && <p className="directory-disclosure-guidance">{guidance}</p>}
          {hasFilter && <span className="hospital-active-caption">Filtered view</span>}
        </div>
        <div id={id} className="hospital-disclosure-layer hospital-tools-layer" aria-hidden={!expanded} inert={!expanded ? true : undefined} data-visible={expanded}>
          <h1 className="hospital-compact-heading">{title}</h1>
          {guidance && <p className="directory-disclosure-guidance">{guidance}</p>}
          {capacitySummary}
          {children}
        </div>
      </div>
    </section>
  );
}
