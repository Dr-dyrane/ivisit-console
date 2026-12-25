// Console design system - signal panel (donor: Requests).
// ARCHITECTURE RULES LIVE HERE: hero region heights (min-h-[270px] / lg:min-h-[330px]),
// eyebrow is a data-derived status or scoped context, never a duplicate page title;
// display-scale headline, subhead width cap. NO entrance motion --
// the shimmer skeleton holds this exact layout and content swaps in where it stood
// (lesson 15; a frozen entrance once left this panel at 39% opacity).
import React from 'react';
import { Shimmer } from './primitives';
import { ChevronRight } from 'lucide-react';

export const SignalEyebrow = ({ label, icon:Icon, className='', onActivate, actionLabel, disabled=false }) => {
  const content=<><Icon className="h-4 w-4" aria-hidden="true"/>{label}</>;
  return onActivate?<button type="button" disabled={disabled} data-actionable-signal className={`${className} min-h-[44px] transition-colors hover:brightness-110 focus-visible:ring-2 focus-visible:ring-current`} aria-label={`${label}. ${actionLabel}`} onClick={onActivate}>{content}<ChevronRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true"/></button>:<span className={className} role="status">{content}</span>;
};

export const SignalPanel = ({ signal, loading, toneClassMap, children, compact = false, onSignalActivate, signalActionLabel }) => {
  const SignalIcon = signal.icon;

  return (
    <section data-signal-panel={compact ? "compact" : undefined} className={compact ? "flex shrink-0 items-end px-3 py-2" : "flex min-h-[270px] items-end px-1 py-3 md:px-3 md:py-5 lg:min-h-[330px]"}>
      <div className="w-full min-w-0">
        {loading ? (
          <div className="space-y-4">
            <Shimmer className="h-8 w-36 rounded-pill" />
            <Shimmer className="h-12 w-3/4 rounded-card md:h-[72px]" />
            <Shimmer className="h-5 w-1/2 rounded-inner" />
          </div>
        ) : (
          <div>
            <SignalEyebrow label={signal.label} icon={SignalIcon} className={`mb-3 inline-flex items-center gap-2 rounded-pill px-3 py-2 text-xs font-semibold ${toneClassMap[signal.tone] || toneClassMap.muted}`} onActivate={onSignalActivate} actionLabel={signalActionLabel}/>
            <h1 className={compact ? "text-[34px] font-semibold leading-[1.05] tracking-tight text-foreground md:text-5xl" : "text-[34px] font-semibold leading-[1.05] tracking-tight text-foreground md:text-6xl"}>
              {signal.headline}
            </h1>
            <p className="mt-3 max-w-lg text-sm leading-6 text-muted-foreground">
              {signal.subhead}
            </p>
          </div>
        )}

        {children}
      </div>
    </section>
  );
};
