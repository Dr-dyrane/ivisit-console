import React from 'react';
import { Loader2, ChevronRight } from 'lucide-react';
import { TapButton } from '../../mobile/canon/Tap';
import { SpatialDestinationGlyph } from '../../console/SpatialDestinationGlyph';
import './todayQuickActions.css';
import { navigationIdentity } from '../../../config/navigationIdentity';
import { ROW_IDENTITY_TONES } from '../../mobile/canon/GroupedList';

// The Today concept uses domain-specific accent colors in its action panel.
// The dock/side navigation retain their independent canonical destination palette.
const TODAY_QUICK_TONES = Object.freeze({
  '/hospitals': 'primary',
  '/ambulances': 'success',
  '/pricing': 'warning',
});
export const todayQuickTone = path => TODAY_QUICK_TONES[path] || navigationIdentity(path).tone;

/** Pure presentation for all three layouts. Existing route handler owns navigation. */
export function TodayQuickActions({ items = [], routingPath, onAction, desktop = false }) {
  if (!items.length) return null;
  return (
    <section aria-label="Quick actions" data-today-quick-section className="min-w-0">
      <h2 className="today-section-title text-foreground">Quick actions</h2>
      <div data-today-quick-grid data-action-count={items.length} data-desktop-quick-grid={desktop?'true':undefined} className="today-quick-panel surface-card">
        {items.map(({ id, icon: Icon, label, path }) => (
          <TapButton
            key={id}
            type="button"
            onClick={() => onAction?.(path)}
            disabled={Boolean(routingPath)}
            data-today-quick-action={id}
            data-today-quick-tone={todayQuickTone(path)}
            data-state={routingPath === path ? 'opening' : 'idle'}
            aria-label={label}
            className="today-quick-row flex w-full min-w-0 items-center gap-3 text-left text-foreground transition-colors focus-visible:ring-2 focus-visible:ring-primary/50 disabled:opacity-60"
          >
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-pill today-quick-iconwell ${ROW_IDENTITY_TONES[todayQuickTone(path)] || ROW_IDENTITY_TONES.muted}`}>
              {routingPath === path ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <SpatialDestinationGlyph path={path} size={36} fallback={Icon}/>}
            </span>
            <span className="min-w-0 flex-1 today-quick-caption">{label}</span>
            <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/70" aria-hidden="true" />
          </TapButton>
        ))}
      </div>
    </section>
  );
}
