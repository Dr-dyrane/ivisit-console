import React from 'react';
import { ChevronRight } from 'lucide-react';
import { TapCard } from '../mobile/canon/Tap';
import { ROW_IDENTITY_TONES } from '../mobile/canon/GroupedList';
import { afterPanelClose } from './afterQuickActionsClose';

// Read-only console action rows use the approved Pricing/Settings grammar.
// An unavailable command is genuinely disabled, not a button that dispatches
// an unrelated modal or a backend call just to explain missing authority.
export const FinanceAction = ({ icon: Icon, label, onClick, unavailable = false, reason, tone = 'muted' }) => (
  <TapCard aria-label={label} aria-disabled={unavailable} disabled={unavailable}
    title={reason} data-state={unavailable ? 'unavailable' : 'available'}
    className="w-full min-h-[52px] flex items-center gap-3 px-2 py-2.5 text-left rounded-inner transition-colors enabled:hover:bg-foreground/[0.05] disabled:opacity-45"
    onClick={event => { if (!unavailable && onClick) afterPanelClose(event.currentTarget.closest('[role="dialog"]'), onClick); }}>
    <span className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center ${ROW_IDENTITY_TONES[tone]}`}><Icon size={18} aria-hidden="true" /></span>
    <span className="min-w-0 flex-1 text-sm font-medium text-foreground">{label}{reason && <span className="block text-xs font-normal text-muted-foreground">{reason}</span>}</span>
    {!unavailable && <ChevronRight size={16} className="shrink-0 text-muted-foreground/60" aria-hidden="true" />}
  </TapCard>
);
