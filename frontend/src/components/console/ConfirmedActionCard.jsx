import React from 'react';
import { Check, X } from 'lucide-react';
import './confirmedActionCard.css';
import { useConfirmedFeedback } from '../../hooks/useConfirmedFeedback';

// Only render after exact authoritative confirmation/readback. No optimistic success.
export const ConfirmedActionCard = ({ title, detail, onDismiss, dismissLabel='Dismiss confirmation', animate=true }) => {
  const anchor=useConfirmedFeedback(animate,title+'|'+(detail||''));
  return <div ref={anchor} data-confirmed-action-card role="status" className="flex min-w-0 items-center justify-between gap-3 rounded-inner bg-emerald-500/10 px-3 py-3 text-sm text-emerald-700 dark:text-emerald-300">
    <div className="min-w-0">
      <p className="font-medium">{title}</p>
      {detail && <p className="mt-1 text-xs">{detail}</p>}
    </div>
    <span data-confirmation-check data-animate={animate?'true':'false'} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-emerald-500/15">
      <Check className="h-5 w-5" strokeWidth={2.5} aria-hidden="true"/>
    </span>
    {onDismiss && <button type="button" onClick={onDismiss} aria-label={dismissLabel} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-pill text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"><X className="h-4 w-4" aria-hidden="true"/></button>}
  </div>;
};
