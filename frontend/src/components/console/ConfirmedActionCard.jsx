import React from 'react';
import { Check, X } from 'lucide-react';
import './confirmedActionCard.css';
import { useConfirmedFeedback } from '../../hooks/useConfirmedFeedback';

// Only render after exact authoritative confirmation/readback. No optimistic success.
export const ConfirmedActionCard = ({ title, detail, onDismiss, dismissLabel='Dismiss confirmation', animate=true, celebrate=animate }) => {
  const anchor=useConfirmedFeedback(celebrate,title+'|'+(detail||''));
  return <div ref={anchor} data-confirmed-action-card role="status" className="relative flex min-w-0 items-start gap-3 rounded-inner bg-emerald-500/10 px-3 py-3 text-sm text-emerald-700 dark:text-emerald-300">
    <span data-confirmation-check data-animate={animate?'true':'false'} className="flex h-10 w-10 shrink-0 items-center justify-center rounded-pill bg-emerald-500/15">
      <Check className="h-5 w-5" strokeWidth={2.5} aria-hidden="true"/>
    </span>
    <div className={`min-w-0 flex-1 ${onDismiss?'pr-10':''}`}>
      <p className="font-medium">{title}</p>
      {detail && <p className="mt-1 text-xs">{detail}</p>}
    </div>
    {onDismiss && <button type="button" onClick={onDismiss} aria-label={dismissLabel} className="absolute right-1 top-0 flex h-11 w-11 items-center justify-center rounded-pill text-emerald-700 hover:bg-emerald-500/10 dark:text-emerald-300"><X className="h-4 w-4" aria-hidden="true"/></button>}
  </div>;
};
