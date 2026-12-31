import React from 'react';
import {ChevronRight} from 'lucide-react';
import {TapCard} from '../mobile/canon/Tap';
import {ROW_IDENTITY_TONES} from '../mobile/canon/GroupedList';

// Same flat action anatomy as FinanceAction and Today Quick Actions. Functional
// controls use legible two-dimensional ink in the canonical restrained wells;
// no extra enclosing panel, border, or large spatial illustration.
export const MapLocationAction=React.forwardRef(function MapLocationAction({icon:Icon,label,tone='muted',chevron=true,disabled=false,...props},ref){
  return <TapCard ref={ref} type="button" data-map-location-action data-location-action-tone={tone} disabled={disabled}
    aria-label={label} className="flex min-h-[52px] w-full items-center gap-3 rounded-inner px-2 py-2 text-left text-foreground transition-colors enabled:hover:bg-foreground/[0.05] focus-visible:ring-2 focus-visible:ring-foreground/50 disabled:opacity-45" {...props}>
    <span data-map-location-action-well className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-icon ${ROW_IDENTITY_TONES[tone]||ROW_IDENTITY_TONES.muted}`}><Icon size={18} aria-hidden="true"/></span>
    <span className="min-w-0 flex-1 break-words text-sm font-medium">{label}</span>
    {chevron&&<ChevronRight aria-hidden="true" size={16} className="shrink-0 text-muted-foreground/70"/>}
  </TapCard>;
});
