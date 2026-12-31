import React from 'react';
import { ChevronRight } from 'lucide-react';
import { TapCard } from '../mobile/canon/Tap';
import { ROW_IDENTITY_TONES, RowTrailingValue } from '../mobile/canon/GroupedList';
import { afterPanelClose } from './afterQuickActionsClose';

// Read-only console action rows use the approved Pricing/Settings grammar.
// An unavailable command is genuinely disabled, not a button that dispatches
// an unrelated modal or a backend call just to explain missing authority.
export const FinanceAction = ({ icon: Icon, label, onClick, unavailable = false, reason, tone = 'muted', chevron = true, handoff = true, meta, selected, busy = false }) => {
  const reasonId = React.useId();
  return <TapCard aria-label={label} aria-disabled={unavailable} disabled={unavailable}
    aria-describedby={reason ? reasonId : undefined} aria-pressed={selected} aria-busy={busy || undefined} data-quick-action-row data-state={unavailable ? 'unavailable' : 'available'}
    className={`w-full min-h-[52px] flex items-center gap-3 px-2 py-2.5 text-left rounded-inner transition-colors enabled:hover:bg-foreground/[0.05] disabled:opacity-45 ${selected ? 'bg-foreground/[0.06] dark:bg-white/[0.08]' : ''}`}
    onClick={event => { if (!unavailable && onClick) { if (handoff) afterPanelClose(event.currentTarget.closest('[role="dialog"]'), onClick); else onClick(); } }}>
    <span className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center ${ROW_IDENTITY_TONES[tone]}`}><Icon size={18} aria-hidden="true" /></span>
    <span className="min-w-0 flex-1 text-sm font-medium text-foreground break-words">{label}{reason && <span id={reasonId} className="block text-xs font-normal text-muted-foreground">{reason}</span>}</span>
    {meta != null && <RowTrailingValue primary>{meta}</RowTrailingValue>}
    {!unavailable && chevron && <ChevronRight size={16} className="shrink-0 text-muted-foreground/60" aria-hidden="true" />}
  </TapCard>;
};
