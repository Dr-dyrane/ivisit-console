import React from 'react';
import { ArrowUpRight, ChevronRight } from 'lucide-react';
import { CopyChip } from '../console/primitives';
import { RowGroupDivider, ROW_IDENTITY_TONES } from './canon/GroupedList';

/**
 * MobileDetailIslands - the shared grouped record summary.
 *
 * Extracted from the MobileVisits flagship (MobileVisitDetailLine) so every expanded
 * detail reads with identical anatomy: a labelled identity icon per fact, never a bare text
 * block (Mobile Energy Rollout, docs/design-system/MOBILE_ENERGY_ROLLOUT_PLAN.md,
 * criterion S6). One canonical surface-card per group (Today donor); transparent rows, no outer border.
 *
 * Tiles are static by default. An item may OPTIONALLY carry `href` (tile renders as an
 * anchor - tel:/maps deep links; http(s) opens in a new tab) or `onPress` (tile renders
 * as a button). Interactive tiles get the canon row press (0.988, respecting reduced motion) and
 * a subtle trailing affordance icon; static tiles render exactly as before.
 *
 * @param {Array<{icon?:Function, label:string, value:React.ReactNode, href?:string, onPress?:Function}>} items
 *        falsy entries are skipped, so callers can inline conditional rows.
 * @param {string} [className]
 */
const TILE_CLASS = 'group flex min-h-14 w-full items-center gap-3 rounded-inner px-2 py-3';
const TONES = { ...ROW_IDENTITY_TONES, brand:'bg-sky-500/10 text-sky-700 dark:bg-sky-300/15 dark:text-sky-100', info:'bg-sky-500/10 text-sky-700 dark:text-sky-200', muted:'bg-foreground/[0.06] text-muted-foreground dark:bg-white/[0.08]' };
const PRESS_CLASS = 'text-left transition-colors motion-safe:transition-transform duration-200 motion-safe:active:scale-[0.988] active:bg-foreground/[0.06] dark:active:bg-white/[0.08] focus-visible:bg-foreground/10';

const islandAriaLabel = (item) => {
  const value = (typeof item.value === 'string' || typeof item.value === 'number') ? String(item.value) : '';
  return value ? `${item.label}: ${value}` : item.label;
};

export const MobileDetailIslands = ({ items = [], className = '', withinGroup = false }) => {
  const rows = (items || []).filter(Boolean);
  if (!rows.length) return null;

  return (
    <div data-detail-group data-row-family="field" className={`${withinGroup ? '' : 'surface-card rounded-card p-4'} ${className}`}>
      {rows.map((item, idx) => {
        const Icon = item.icon;
        const key = item.label ? `${item.label}-${idx}` : idx;
        const body = (
          <>
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-pill ${TONES[item.tone] || TONES.muted}`}>
              {Icon && <Icon size={15} />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="eyebrow block">
                {item.label}
              </span>
              <span className="mt-1 block break-words text-sm font-semibold text-foreground">
                {item.value === null || item.value === undefined || item.value === '' ? 'Not set' : item.value}
              </span>
            </span>
          </>
        );

        let element;
        if (item.href) {
          element = (
            <a
              data-interactive-row
              key={key}
              href={item.href}
              rel="noopener noreferrer"
              target={/^https?:/i.test(item.href) ? '_blank' : undefined}
              aria-label={islandAriaLabel(item)}
              style={{ WebkitTapHighlightColor: 'transparent' }}
              className={`${TILE_CLASS} ${PRESS_CLASS}`}
            >
              {body}
              <ArrowUpRight size={14} className="shrink-0 text-muted-foreground/75 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5" />
            </a>
          );
        } else if (item.onPress) {
          element = (
            <button
              data-interactive-row
              key={key}
              type="button"
              onClick={item.onPress}
              aria-label={islandAriaLabel(item)}
              style={{ WebkitTapHighlightColor: 'transparent' }}
              className={`${TILE_CLASS} ${PRESS_CLASS}`}
            >
              {body}
              <ChevronRight size={14} className="shrink-0 text-muted-foreground/75 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5 motion-safe:group-focus-visible:translate-x-0.5" />
            </button>
          );
        } else {
          element = <div className={TILE_CLASS}>{body}</div>;
        }
        return <React.Fragment key={key}>{item.copyValue ? <div className="flex items-center gap-1"><div className="min-w-0 flex-1">{element}</div><CopyChip compact={false} value={item.copyValue} label={item.copyLabel||`Copy ${item.label.toLowerCase()}`}/></div> : element}{idx<rows.length-1&&<RowGroupDivider family="field" needed inset={56}/>}</React.Fragment>;
      })}
    </div>
  );
};

export default MobileDetailIslands;
