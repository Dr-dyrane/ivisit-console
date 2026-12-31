import React, { useId, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { DirectoryAddButton, SearchAddContext } from './DirectoryAdd';
import { SignalEyebrow, COMPACT_DISPLAY_HEADLINE } from './SignalPanel';
import { ExpressiveNumber } from './ExpressiveNumber';
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem } from '../ui/dropdown-menu';
import '../pages/hospitals/hospitalDirectoryDisclosure.css';
import './directoryDisclosure.css';
import { DirectoryFindContext } from './DirectoryFindContext';

// Hospital v1.0.60 is the visual reference; the domain remains the sole owner
// of its headline, counts, state, callbacks and controls. Never synthesize a count.
const findChildren = children => React.Children.toArray(children).flatMap(child =>
  React.isValidElement(child) && child.type === React.Fragment ? findChildren(child.props.children) : [child]);
const orderFindChildren = children => {
  const all = findChildren(children);
  return [...all.filter(child => child?.type?.directorySearch), ...all.filter(child => !child?.type?.directorySearch)];
};

export function DirectoryDisclosure({
  headline, lead, hasFilter, onSignalActivate, actionLabel = 'Show matching records',
  children, capacitySummary, subhead, addActions, addControl = null, secondaryControl = null, className = '', findTitle = 'Find',
}) {
  const [expanded, setExpanded] = useState(false);
  const [actionsHost,setActionsHost] = useState(null);
  const id = useId();
  const toggle = useRef(null);
  const openingAction = useRef(null);
  const addTrigger = useRef(null);
  const finishMenu = event => {
    const action = openingAction.current;
    if (!action) return;
    event.preventDefault();
    openingAction.current = null;
    // WebKit moves focus back into an exiting Radix menu. Only opt-in
    // workflows wait for its unmount before rendering an editable field.
    if (action.afterMenuClose && addTrigger.current?.isConnected) {
      addTrigger.current.focus({ preventScroll: true });
      if (action.returnFocusRef) action.returnFocusRef.current = addTrigger.current;
      action.onSelect();
    }
  };
  const menuActions = (addActions || []).filter(action => typeof action.onSelect === 'function');
  const add = menuActions.length > 0 ? (
    <DropdownMenu modal={false} onOpenChange={open=>{if(open)openingAction.current=null;}}>
      <DropdownMenuTrigger asChild>
        <DirectoryAddButton ref={addTrigger} aria-label="Add" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label="Add options" onCloseAutoFocus={finishMenu}>
        {menuActions.map(action=><DropdownMenuItem key={action.label} className="min-h-11 px-3" onSelect={()=>{
          openingAction.current = action;
          if (!action.afterMenuClose) action.onSelect();
        }}>{action.label}</DropdownMenuItem>)}
      </DropdownMenuContent>
    </DropdownMenu>
  ) : addControl;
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
        if (event.key === 'Escape' && expanded && !event.defaultPrevented && event.currentTarget.contains(event.target)) {
          event.preventDefault(); setExpanded(false); toggle.current?.focus();
        }
      }}>
      <div className="hospital-disclosure-chrome" data-hospital-tone={tone}>
        {expanded ? <h1 className="hospital-find-title">{findTitle}</h1> : <SignalEyebrow quiet marker="dot" label={lead?.label || 'Directory'}
          className="hospital-signal-eyebrow inline-flex items-center gap-2 text-xs font-semibold"
          onActivate={activate} actionLabel={actionLabel}/>}
        <div className="flex shrink-0 items-center gap-2">
          {expanded && <div ref={setActionsHost} className="flex items-center gap-1" data-directory-find-actions/>}
          <button ref={toggle} type="button" className="hospital-disclosure-toggle surface-control rounded-pill focus-visible:ring-2 focus-visible:ring-current"
            aria-expanded={expanded} aria-controls={id} onClick={() => setExpanded(v => !v)}
            aria-label={expanded ? 'Hide search and filters' : 'Show search and filters'}>
            {hasFilter && <span className="hospital-disclosure-active" aria-label="Filters active"/>}
            {!expanded && <Search size={16} aria-hidden="true"/>}
            <span>{expanded ? 'Done' : 'Find'}</span>
          </button>
          {!expanded && secondaryControl}
          {!expanded && add}
        </div>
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
          <DirectoryFindContext.Provider value={{expanded,actionsHost}}>
            <SearchAddContext.Provider value={null}>{orderFindChildren(children)}</SearchAddContext.Provider>
          </DirectoryFindContext.Provider>
          {capacitySummary}
        </div>
      </div>
    </section>
  );
}
