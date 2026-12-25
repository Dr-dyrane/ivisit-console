import React from 'react';
import { Check, X } from 'lucide-react';
import './confirmedActionCard.css';
import { useConfirmedFeedback } from '../../hooks/useConfirmedFeedback';

const OUTCOME = {
  success: {surface:'bg-emerald-500/10 text-emerald-700 dark:text-emerald-300',orb:'bg-emerald-500/15',hover:'hover:bg-emerald-500/10'},
  warning: {surface:'bg-amber-500/10 text-amber-700 dark:text-amber-200',orb:'bg-amber-500/15',hover:'hover:bg-amber-500/10'},
  danger: {surface:'bg-destructive/10 text-destructive',orb:'bg-destructive/15',hover:'hover:bg-destructive/10'},
  muted: {surface:'bg-foreground/[0.05] text-muted-foreground',orb:'bg-foreground/[0.08]',hover:'hover:bg-foreground/10'},
};

// Only render after exact authoritative confirmation/readback. Confirmation of a negative outcome is not a positive outcome.
export const ConfirmedActionCard = ({ title, detail, onDismiss, dismissLabel='Dismiss confirmation', animate=true, celebrate=animate, tone='success', icon:Icon=Check }) => {
  const outcome=OUTCOME[tone]||OUTCOME.success;
  const anchor=useConfirmedFeedback(celebrate&&tone==='success',title+'|'+(detail||''));
  return <div ref={anchor} data-confirmed-action-card data-outcome-tone={tone} role="status" className={`relative flex min-w-0 items-start gap-3 rounded-inner px-3 py-3 text-sm ${outcome.surface}`}>
    <span data-confirmation-check data-animate={animate?'true':'false'} className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-pill ${outcome.orb}`}>
      <Icon className="h-5 w-5" strokeWidth={2.5} aria-hidden="true"/>
    </span>
    <div className={`min-w-0 flex-1 ${onDismiss?'pr-10':''}`}>
      <p className="font-medium">{title}</p>
      {detail && <p className="mt-1 text-xs">{detail}</p>}
    </div>
    {onDismiss && <button type="button" onClick={onDismiss} aria-label={dismissLabel} className={`absolute right-1 top-0 flex h-11 w-11 items-center justify-center rounded-pill text-current ${outcome.hover}`}><X className="h-4 w-4" aria-hidden="true"/></button>}
  </div>;
};
