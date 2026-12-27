import React from 'react';
import { CalendarClock, History } from 'lucide-react';

const surfaceClass = {
  mobile: 'min-h-10 px-3',
  tablet: 'min-h-11 px-3',
};

// Source is a separate scope, not a lifecycle filter. Both destinations are
// visible and explicit so the operator knows what will happen before tapping.
export const VisitSourceToggle = ({ viewMode = 'all', onChange, surface = 'mobile' }) => (
  <div role="group" aria-label="Visit record source" className="inline-flex items-center gap-1 rounded-button bg-muted/30 p-1">
    {[
      {id:'all',label:'History',actionLabel:'Show visit history',icon:History},
      {id:'scheduled',label:'Appointments',actionLabel:'Show scheduled visits',icon:CalendarClock},
    ].map(({id,label,actionLabel,icon:Icon})=>{
      const active=viewMode===id;
      return <button key={id} type="button" aria-label={actionLabel} aria-pressed={active}
        onClick={()=>{if(!active)onChange?.(id)}} data-state={active?'active':'idle'}
        className={`flex shrink-0 items-center justify-center gap-1.5 rounded-inner text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/25 ${surfaceClass[surface]||surfaceClass.mobile} ${active?'bg-foreground text-background':'text-muted-foreground hover:bg-foreground/10 hover:text-foreground'}`}>
        <Icon size={16} aria-hidden="true"/>{label}
      </button>;
    })}
  </div>
);
export default VisitSourceToggle;
