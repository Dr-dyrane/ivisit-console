import React from 'react';
import { Loader2 } from 'lucide-react';
import { TapButton } from '../../mobile/canon/Tap';
import './todayQuickActions.css';

/** Pure presentation for all three layouts. Existing route handler owns navigation. */
export function TodayQuickActions({ items = [], routingPath, onAction, desktop = false }) {
  if (!items.length) return null;
  return (
    <section aria-label="Quick actions" data-today-quick-section className="min-w-0">
      <h2 className="mb-3 text-sm font-medium text-foreground">Quick actions</h2>
      <div data-today-quick-grid data-action-count={items.length} data-desktop-quick-grid={desktop?'true':undefined} className="grid gap-2">
        {items.map(({ id, icon: Icon, label, detail, path }) => (
          <TapButton
            key={id}
            type="button"
            onClick={() => onAction?.(path)}
            disabled={Boolean(routingPath)}
            data-today-quick-action={id}
            data-state={routingPath === path ? 'opening' : 'idle'}
            aria-label={label}
            className="surface-card flex min-h-11 min-w-0 items-center gap-2.5 rounded-card px-3 py-3 text-left text-foreground transition-colors hover:bg-card/90 focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-60"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-pill identity-orb bg-primary/10 text-primary">
              {routingPath === path ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Icon className="h-4 w-4" aria-hidden="true" />}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium leading-5 break-words">{label}</span>
              <span className="block text-xs font-normal leading-4 text-muted-foreground break-words">{detail}</span>
            </span>
          </TapButton>
        ))}
      </div>
    </section>
  );
}
