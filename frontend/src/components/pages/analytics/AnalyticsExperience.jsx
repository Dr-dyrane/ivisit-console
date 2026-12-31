import React, { useId, useState } from 'react';
import './AnalyticsExperience.css';
import { Activity, BarChart3, ChevronDown, RefreshCw } from 'lucide-react';
import { useRouteIviContext } from '../../../features/copilot/ConsoleCopilotContext';
import { createAnalyticsStatisticsRequest } from '../../../features/copilot/finalDomainRequests';
import { SignalEyebrow } from '../../console/SignalPanel';
import { Shimmer } from '../../console/primitives';
import { formatAnalyticsWindow, formatMetricNumber, formatResponseMinutes } from '../../analytics/AnalyticsSummaryPrimitives';
import { formatAnalyticsCurrency, getAnalyticsAudienceLabel, getBreakdownColor } from './analyticsDesktopModel';
import { getAnalyticsCapacityPresentation } from './analyticsCapacityModel';
import { ANALYTICS_SEARCH_WINDOWS, hasAnalyticsTrendActivity } from './analyticsRangeSearch';

const UNAVAILABLE = 'Unavailable';
const number = formatMetricNumber;
const actionClass = 'motion-safe:transition-colors motion-safe:duration-150 flex h-11 w-11 shrink-0 items-center justify-center rounded-pill text-foreground hover:bg-foreground/10 focus-visible:ring-2 focus-visible:ring-current disabled:opacity-40';
const WINDOW_OPTIONS = ANALYTICS_SEARCH_WINDOWS;

export function compareFullDays(series, complete) {
  if (!complete || series.length < 4) return null;
  const full = series.slice(0, -1);
  const n = Math.floor(full.length / 2);
  const sum = rows => rows.reduce((total, row) => total + Number(row.requests || 0), 0);
  const previous = sum(full.slice(-2 * n, -n));
  const recent = sum(full.slice(-n));
  if (!previous && !recent) return null;
  return { n, label: previous === 0 ? 'New activity' : `${recent > previous ? '+' : ''}${Math.round((recent - previous) * 100 / previous)}%` };
}

function SearchActivity({ range, inline = false }) {
  return <div role="status" className={inline ? "mt-2 flex items-center gap-2 text-xs text-muted-foreground" : "flex h-[clamp(132px,22vw,250px)] items-center justify-center gap-2 text-sm text-muted-foreground"}>
    <svg data-analytics-search-runner viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="analytics-search-runner h-5 w-5 shrink-0" aria-hidden="true">
      <circle cx="16" cy="4" r="2"/>
      <path d="m14 9-3 5 4 3-4 5M11 14l-4 4H3M14 9l4 4 3-2M14 9l-5-1-4 4"/>
    </svg>
    <span>Checking {formatAnalyticsWindow(range)}</span>
  </div>;
}

function Trend({ series, selected, setSelected }) {
  const id = useId();
  const max = Math.max(1, ...series.map(row => Number(row.requests) || 0));
  const points = series.map((row, i) => ({
    x: 4 + (i / Math.max(1, series.length - 1)) * 592,
    y: 170 - (Number(row.requests || 0) / max) * 150,
  }));
  const path = points.map((point, i) => `${i ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ');
  const active = selected == null ? null : points[selected];
  const selectAt = e => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width * 600 - 4) / 592;
    setSelected(Math.max(0, Math.min(series.length - 1, Math.round(x * (series.length - 1)))));
  };
  return <div>
    <div data-analytics-trend role="slider" aria-label="Daily requests" aria-valuemin={1} aria-valuemax={series.length}
      aria-valuenow={(selected ?? series.length - 1) + 1}
      aria-valuetext={`${series[selected ?? series.length - 1].day}: ${series[selected ?? series.length - 1].requests} requests`}
      tabIndex={0}
      onPointerDown={e => { e.stopPropagation(); e.currentTarget.setPointerCapture?.(e.pointerId); selectAt(e); }}
      onPointerMove={e => { if (e.pointerType === 'mouse' || e.buttons || e.currentTarget.hasPointerCapture?.(e.pointerId)) selectAt(e); }}
      onPointerUp={e => { if (e.currentTarget.hasPointerCapture?.(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId); setSelected(null); }}
      onPointerCancel={() => setSelected(null)} onLostPointerCapture={() => setSelected(null)} onPointerLeave={e => { if (!e.currentTarget.hasPointerCapture?.(e.pointerId)) setSelected(null); }} onBlur={() => setSelected(null)}
      onKeyDown={e => { const index = selected ?? series.length - 1; const next = { ArrowLeft: index - 1, ArrowDown: index - 1, ArrowRight: index + 1, ArrowUp: index + 1, Home: 0, End: series.length - 1 }[e.key]; if (e.key === 'Escape') { setSelected(null); return; } if (next !== undefined) { e.preventDefault(); setSelected(Math.max(0, Math.min(series.length - 1, next))); } }}
      className="relative h-[clamp(132px,22vw,250px)] w-full cursor-crosshair touch-pan-y rounded-inner focus-visible:ring-2 focus-visible:ring-sky-500/70">
      <svg viewBox="0 0 600 180" preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible text-sky-600 dark:text-sky-400" aria-hidden="true">
        <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop stopColor="currentColor" stopOpacity=".20"/><stop offset="1" stopColor="currentColor" stopOpacity="0"/></linearGradient></defs>
        <g className="text-sky-600 dark:text-sky-400">
          <path d={`${path} L 596 180 L 4 180 Z`} fill={`url(#${id})`}/>
          <path d={path} fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke"/>
        </g>
      </svg>
      <div data-analytics-scrub aria-hidden="true" className="analytics-scrub pointer-events-none absolute inset-y-0" style={{left:`${(active?.x ?? points[points.length-1].x) / 6}%`,opacity:active?1:0}}>
        <span className="analytics-scrub-line"/>
        <span className="analytics-scrub-dot absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-pill bg-sky-500" style={{top:`${(active?.y ?? points[points.length-1].y) / 1.8}%`}}/>
      </div>
    </div>
    <div className="flex justify-between px-1 pt-2 text-[11px] font-medium tabular-nums text-muted-foreground"><span>{series[0].shortDay}</span><span>{series[series.length-1].shortDay}</span></div>
  </div>;
}

function Breakdown({ title, items = [], category, ready }) {
  const rows = items.filter(row => Number(row.value) > 0);
  const total = rows.reduce((sum, row) => sum + Number(row.value), 0);
  return <section className="min-w-0">
    <h2 className="text-lg font-semibold tracking-tight">{title}</h2>
    {!ready ? <p className="mt-4 text-sm text-muted-foreground">{UNAVAILABLE}</p> : !total ? <p className="mt-4 text-sm text-muted-foreground">No records in this window</p> : <>
      <div className="mt-4 flex h-2.5 w-full overflow-hidden rounded-pill bg-muted/30" aria-hidden="true">
        {rows.map(row => <span key={row.name} style={{flex: `0 0 ${row.value / total * 100}%`, backgroundColor:getBreakdownColor(row.name,category)}}/>)}
      </div>
      <div className="mt-3 space-y-0.5">
        {rows.map(row => <div key={row.name} className="flex min-h-9 items-center gap-2.5 text-sm">
          <span className="h-2.5 w-2.5 shrink-0 rounded-pill" style={{backgroundColor:getBreakdownColor(row.name,category)}}/>
          <span className="min-w-0 flex-1">{row.name}</span>
          <span className="font-semibold tabular-nums">{number(row.value)}</span><span className="w-10 text-right text-xs tabular-nums text-muted-foreground">{Math.round(row.value / total * 100)}%</span>
        </div>)}
      </div>
    </>}
  </section>;
}

function MetricGroup({ title, rows, notice }) {
  return <section className="min-w-0">
    <h2 className="mb-3 text-lg font-semibold tracking-tight">{title}</h2>
    <div data-atlas-metric-group className="py-2">
      {notice}
      {rows.map(({label, value, detail, credit}) => <div key={label} className="flex min-h-12 items-center justify-between gap-4 py-2.5">
        <div className="min-w-0"><p className="text-sm font-medium">{label}</p>{detail && <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{detail}</p>}</div>
        <span className={`max-w-[52%] shrink-0 text-right text-sm font-semibold tabular-nums [overflow-wrap:anywhere] ${credit ? 'text-emerald-600 dark:text-emerald-400' : 'text-foreground'}`}>{value}</span>
      </div>)}
    </div>
  </section>;
}

export function AnalyticsExperience({ stats = {}, requestSample, timeRange, snapshotTimeRange, onTimeRangeChange, onRefresh, onOpenDetails, requestsByDay = [], requestsByStatus, emergencyTypes, hospitalCapacity, subscriptionStats, financeSummary, roleContext, sourceReadiness, canReadSubscriptionAnalytics, canReadFinanceAnalytics, isLoading, isFetching, searchingRange, snapshotReady, statusBanners, financeIssue, detailsOpening=false, presentation = 'compact' }) {
  const [selection, setSelection] = useState(null);
  useRouteIviContext(createAnalyticsStatisticsRequest({stats,requestSample,sourceReadiness,isFetching}));
  const window = snapshotTimeRange || timeRange;
  const ready = Boolean(sourceReadiness?.requests);
  const complete = requestSample?.complete === true;
  const pending = isLoading && !snapshotReady;
  const series = ready && complete && hasAnalyticsTrendActivity(requestsByDay) ? requestsByDay : [];
  const selected = selection?.series === series ? selection.index : null;
  const setSelected = index => setSelection(index == null ? null : {series,index});
  const day = selected == null ? null : series[selected];
  const comparison = ready ? compareFullDays(series, complete) : null;
  const capacity = getAnalyticsCapacityPresentation({sourceReady:sourceReadiness?.hospitalCapacity,capacity:hospitalCapacity});
  const count = (key, source = 'requests') => sourceReadiness?.[source] ? number(stats[key]) : UNAVAILABLE;
  const money = (key, sign = '') => {
    if (!sourceReadiness?.finance || !Number.isFinite(Number(financeSummary?.[key]))) return UNAVAILABLE;
    const value = Number(financeSummary[key]);
    const formatted = formatAnalyticsCurrency(value, financeSummary?.currency);
    return formatted === UNAVAILABLE || value <= 0 ? formatted : sign + formatted;
  };
  const timed = Number(stats.responseSampleSize) || 0;
  return <div className={`mx-auto w-full min-w-0 px-4 pb-8 pt-3 sm:px-6 sm:pt-5 lg:px-8 ${presentation === 'compact' ? 'max-w-5xl' : ''}`} data-analytics-experience data-analytics-presentation={presentation}>
    <div className="space-y-8" data-analytics-layout>
    <section aria-label="Request activity" className="min-w-0" data-testid="analytics-work-surface">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <SignalEyebrow quiet icon={Activity} label={getAnalyticsAudienceLabel(roleContext)} className="inline-flex items-center gap-2 rounded-pill px-3 py-2 text-xs font-semibold"/>
        <div className="flex items-center">
          <button type="button" aria-label="View statistics details" onClick={onOpenDetails} aria-busy={detailsOpening} data-state={detailsOpening ? 'opening' : 'idle'} disabled={!ready||detailsOpening} className={actionClass}><BarChart3 className="h-5 w-5" aria-hidden="true"/></button>
          <button type="button" aria-label="Refresh statistics" onClick={onRefresh} disabled={isFetching} className={actionClass}><RefreshCw className={`h-4 w-4 ${isFetching&&!searchingRange?'motion-safe:animate-spin':''}`} aria-hidden="true"/></button>
        </div>
      </div>
      <div className="mt-4 min-h-[112px]">
        <p className="text-sm font-medium text-muted-foreground">{day ? day.day : complete ? 'Requests' : ready ? 'Latest loaded requests' : 'Requests'} · {formatAnalyticsWindow(window)}</p>
        {pending ? <Shimmer className="mt-3 h-16 w-40 rounded-inner"/> : <h1 className="mt-1 text-[clamp(3.5rem,8vw,5.5rem)] font-bold leading-[1.02] tracking-[-.075em] tabular-nums [overflow-wrap:anywhere]" data-analytics-hero-value>{ready ? number(day ? day.requests : stats.totalEmergencies) : '—'}</h1>}
        {ready && comparison && <p aria-hidden={day ? true : undefined} className={`mt-2 text-xs text-muted-foreground ${day ? 'invisible' : ''}`}><span className="font-semibold text-foreground">{comparison.label}</span> vs prior {comparison.n} full days</p>}
        {ready && !complete && <p data-testid="analytics-request-sample-state" className="mt-2 text-xs font-medium text-amber-700 dark:text-amber-300">Partial sample · {number(requestSample?.returnedCount ?? stats.totalEmergencies)} loaded</p>}
        {isFetching && !searchingRange && <p role="status" className="mt-2 text-xs text-muted-foreground">{snapshotReady ? 'Updating · showing last loaded window' : 'Loading statistics…'}</p>}
      </div>
      {searchingRange && !pending && <SearchActivity range={searchingRange} inline/>}
      {pending ? searchingRange ? <SearchActivity range={searchingRange}/> : <Shimmer className="mt-3 h-[160px] rounded-inner"/> : series.length ? <Trend series={series} selected={selected} setSelected={setSelected}/> :
        <div className="flex min-h-[100px] items-center justify-center py-4 text-center text-sm text-muted-foreground">{!ready ? 'Request activity unavailable' : !complete ? 'Trend unavailable for a partial sample' : Number(stats.totalEmergencies) > 0 ? 'Trend unavailable for these records' : 'No requests in this window'}</div>}
      <div role="group" aria-label="Analytics time window" className="mt-4 flex items-center justify-center gap-2">
        {WINDOW_OPTIONS.map(range => <button key={range} type="button" aria-pressed={timeRange===range} aria-label={formatAnalyticsWindow(range)} onClick={() => {setSelected(null);onTimeRangeChange(range);}} className={`motion-safe:transition-colors motion-safe:duration-150 min-h-11 min-w-[66px] rounded-pill px-3 text-xs font-semibold focus-visible:ring-2 focus-visible:ring-current ${timeRange===range?'bg-foreground/10 text-foreground':'text-muted-foreground hover:bg-foreground/5'}`}>{range.toUpperCase()}</button>)}
      </div>
      {statusBanners}
    </section>
    {!pending && <>
      <div data-testid="analytics-breakdowns-section" className="grid gap-7 md:grid-cols-2">
        <Breakdown title="Request outcomes" items={requestsByStatus} ready={ready}/>
        <Breakdown title="Case mix" items={emergencyTypes} category ready={ready}/>
      </div>
      <div data-analytics-metrics className="grid gap-7 md:grid-cols-2">
        <MetricGroup title="Operational health" rows={[
          {label:'Average response',value:ready?formatResponseMinutes(stats.avgResponseTime,timed):UNAVAILABLE,detail:ready?`${number(timed)} timed requests`:null},
          {label:capacity.label,value:capacity.value,detail:capacity.detail}
        ]}/>
        <MetricGroup title="Network" rows={[
          {label:'Facilities',value:count('totalHospitals','hospitals')},
          {label:'Fleet',value:count('totalAmbulances','ambulances')},
          {label:'Profiles',value:count('totalUsers','users')}
        ]}/>
        {canReadFinanceAnalytics && <MetricGroup title="Payments" notice={financeIssue ? <div role="status" data-testid="analytics-source-state" className="flex items-center justify-between gap-3 py-2 text-sm text-amber-700 dark:text-amber-200"><span>{financeIssue.detail}</span><button type="button" onClick={onRefresh} disabled={isFetching} className="min-h-11 shrink-0 rounded-pill px-3 font-semibold hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-current">Retry</button></div> : null} rows={financeIssue && !sourceReadiness?.finance ? [] : [
          {label:'Credits',value:money('totalCredits','+'),credit:Boolean(sourceReadiness?.finance && financeSummary?.totalCredits > 0)},
          {label:'Debits',value:money('totalDebits','−')},
          {label:'Today',value:money('todayCredits','+')},
          {label:'Daily average',value:money('dailyAverageCredits')}
        ]}/>}
        {canReadSubscriptionAnalytics && <MetricGroup title="Subscribers" rows={sourceReadiness?.subscriptions && subscriptionStats?.sample?.complete === true ? [
          {label:'Subscribers',value:number(subscriptionStats.total)},
          {label:'Active',value:number(subscriptionStats.active)},
          {label:'Paid tier',value:number(subscriptionStats.paid)},
          {label:'Paid-tier share',value:`${Number(subscriptionStats.paidConversionRate || 0).toFixed(1)}%`}
        ] : [{label:'Subscriber statistics',value:UNAVAILABLE,detail:'Complete subscriber records are not available.'}]}/>}
      </div>
      <details className="group py-2.5">
        <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-3 text-sm font-semibold focus-visible:ring-2 focus-visible:ring-current">About these statistics <ChevronDown className="h-4 w-4 text-muted-foreground motion-safe:transition-transform motion-safe:duration-150 group-open:rotate-180" aria-hidden="true"/></summary>
        <p className="pb-2 text-xs leading-relaxed text-muted-foreground">Request data is scoped to your access and selected window. Network counts reflect available records. Response time includes only requests with usable timing.</p>
      </details>
    </>}
    </div>
  </div>;
}
