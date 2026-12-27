import React from 'react';
import { CalendarClock } from 'lucide-react';

const surfaceClass = {
  mobile: 'min-h-10 px-3 rounded-button surface-group',
  tablet: 'min-h-11 px-3 rounded-button surface-group',
};

export const VisitSourceToggle = ({ viewMode = 'all', onChange, surface = 'mobile' }) => {
  const scheduled = viewMode === 'scheduled';
  const actionLabel = scheduled ? 'Show visit history' : 'Show scheduled visits';

  return (
    <button
      type="button"
      onClick={() => onChange?.(scheduled ? 'all' : 'scheduled')}
      aria-label={actionLabel}
      aria-pressed={scheduled}
      title={actionLabel}
      data-state={scheduled ? 'active' : 'idle'}
      className={`flex shrink-0 items-center justify-center transition-all active:scale-[0.96] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/25 ${surfaceClass[surface] || surfaceClass.mobile} ${scheduled
        ? 'bg-foreground text-background'
        : 'text-muted-foreground hover:bg-foreground/10 hover:text-foreground'
      }`}
    >
      <CalendarClock className="h-[16px] w-[16px] shrink-0" aria-hidden="true" />
      <span className="ml-1.5 text-xs font-medium">{scheduled ? 'Appointments' : 'History'}</span>
    </button>
  );
};

export default VisitSourceToggle;
