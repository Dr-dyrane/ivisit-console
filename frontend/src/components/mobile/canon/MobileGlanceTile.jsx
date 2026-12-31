import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, Loader2 } from 'lucide-react';
import { splitTodayCount, TODAY_SIGNAL_INK } from './metricPresentation';

export const MobileGlanceTile = ({
  item,
  onPress = null,
  routingPath = null,
  navigationPending = false,
  toneClassMap,
  dataAttr = 'data-mobile-glance',
  variant = 'default',
}) => {
  const actionKey = item.path || item.actionKey;
  const interactive = Boolean(onPress && actionKey);
  const isOpening = interactive && Boolean(routingPath) && routingPath === actionKey;
  const tone = toneClassMap[item.tone] || toneClassMap.muted;
  const Icon = item.icon;
  const Component = interactive ? motion.button : motion.div;
  const signal = variant === 'signal';
  const metric = splitTodayCount(item.value);
  const ink = TODAY_SIGNAL_INK[item.tone] || TODAY_SIGNAL_INK.muted;
  // Actionable work has priority over historical change. Keep one signal slot
  // and one truthful caption; when nothing awaits review, a real trend may lead.
  const composition = item.composition && (item.composition.value > 0 || !item.trend) ? item.composition : null;
  const trend = composition ? null : item.trend;
  const contextSignal = trend || composition;
  const footer = trend?.shortLabel || composition?.label || item.unit || (metric.count !== null ? metric.label : '');
  if (signal) return (
    <Component
      {...(interactive ? { type:'button', onClick: event => onPress(event, actionKey, item), disabled:navigationPending, 'aria-busy':isOpening || undefined, whileTap:{scale:0.988}, 'aria-label':`${item.label}: ${item.value}${contextSignal || item.unit ? ', ' + (trend?.label || footer) : ''}${isOpening ? ', opening' : ''}` } : {})}
      {...{[dataAttr]:String(item.label || '').toLowerCase()}}
      data-state={isOpening ? 'opening' : 'idle'}
      data-today-metric-tile
      data-today-tone={item.tone}
      className="surface-card today-metric-tile flex min-w-0 flex-col items-start text-left"
    >
      <span className="today-metric-label flex min-w-0 items-center gap-1.5 text-muted-foreground">
        <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full bg-current ${ink}`}/>{item.label}
      </span>
      <span className={`${metric.count !== null ? 'today-metric-number' : 'today-metric-text'} ${ink} [overflow-wrap:anywhere]`} data-today-metric-value>{metric.count ?? metric.label}</span>
      <span className="today-metric-bottom flex w-full min-w-0 items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="min-w-0">{footer}</span>
        {isOpening ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true"/> : trend ? <svg aria-hidden="true" data-today-card-signal="trend" className="today-card-signal" viewBox="0 0 44 22"><polyline points={trend.points} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"/></svg>
          : composition ? <svg aria-hidden="true" data-today-card-signal="composition" className="today-card-composition" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".18" strokeWidth="2.5"/>
            {composition.value > 0 && <circle data-today-composition-arc cx="12" cy="12" r="9" fill="none" stroke="var(--ds-expressive-warning)" strokeWidth="2.5" strokeLinecap="round" pathLength="100" strokeDasharray={`${100 * composition.value / composition.total} 100`} transform="rotate(-90 12 12)"/>}
          </svg>
          : interactive ? <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true"/> : Icon ? <Icon className="h-4 w-4 shrink-0" aria-hidden="true"/> : null}
      </span>
    </Component>
  );

  return (
    <Component
      {...(interactive ? {
        type: 'button',
        onClick: (event) => onPress(event, actionKey),
        whileTap: { scale: 0.988 },
        'aria-label': `${item.label}: ${item.value}${isOpening ? ', opening' : ''}`,
      } : {})}
      {...{ [dataAttr]: String(item.label || '').toLowerCase() }}
      data-state={isOpening ? 'opening' : 'idle'}
      className={`surface-card flex min-h-[72px] items-start justify-between gap-2 rounded-inner px-4 py-3 text-left ${interactive
        ? 'transition-colors active:bg-foreground/[0.08] dark:active:bg-white/[0.10]'
        : ''}`}
    >
      <span className="min-w-0">
        <span className="block text-[11px] font-medium text-muted-foreground">{item.label}</span>
        <span className="mt-1 block text-[15px] font-semibold leading-tight text-foreground [overflow-wrap:anywhere]">
          {item.value}
        </span>
      </span>
      <span className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-pill ${tone}`}>
        {isOpening ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : interactive ? (
          <ArrowRight className="h-3.5 w-3.5" />
        ) : Icon ? (
          <Icon className="h-3.5 w-3.5" />
        ) : null}
      </span>
    </Component>
  );
};
