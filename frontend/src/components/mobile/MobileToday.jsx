import { ExpressiveNumber } from '../console/ExpressiveNumber';
import { SpatialDestinationGlyph } from '../console/SpatialDestinationGlyph';
import { SignalEyebrow, COMPACT_DISPLAY_HEADLINE, DESKTOP_DISPLAY_HEADLINE } from '../console/SignalPanel';
import React, { useCallback, useState, useLayoutEffect, useRef } from 'react';
import {
    Activity,
    ArrowRight,
    ChevronDown,
    Loader2,
    LockKeyhole,
} from 'lucide-react';
import { PullToRefresh } from './PullToRefresh';
import { MobilePageShell } from './MobilePageShell';
import { useFeedback } from '../../hooks/useFeedback';
import { FEEDBACK_TYPES } from '../../contexts/FeedbackContext';
// Mobile canon kit: the loading truth (forced warm-up + Updating pill), the
// hairline whisper, and the control press primitive live in shared components
// (extraction source: CANON_COMPONENT_SPECS.md). This page keeps its DOMAIN -
// the Today dashboard presentation (hero, glance tiles, action-sheet rows).
// grammar:hero=inline signal-first hero -- bespoke (signal pill + headline + subhead
// + role pill), a gap-2 div anchoring aria-live on the Updating pill; see below.
// Kept PAGE-LOCAL on purpose (fidelity-first): the hero markup (the kit
// MobileHero's status row is a gap-3 span with role="status"/aria-live; this
// donor ships a gap-2 div and anchors the live region on the Updating pill
// instead), the dashboard-shaped load scaffold (the kit only has the grouped-
// list scaffold), and the action-row presses. The Today-height glance tile is
// shared so other dashboards cannot drift into taller private stat cards.
import { useSkeletonWarmup, UpdatingPill } from './canon/Loading';
import { ROW_IDENTITY_TONES as toneClass } from './canon/GroupedList';
import { TapButton } from './canon/Tap';
import { MobileGlanceTile } from './canon/MobileGlanceTile';
import './todayPresentation.css';
import { splitTodayCount, TODAY_SIGNAL_INK } from './canon/metricPresentation';
import { TodayQuickActions } from '../pages/today/TodayQuickActions';
import { getTodayRecommendationPresentation } from '../pages/today/todayRecommendationPresentation';

/**
 * MobileToday — the mobile-canon presentation of the Today home (a DASHBOARD, not a
 * list page: no KPI strip, no search, no recency groups, no detail sheets).
 *
 * PURE PRESENTATION. TodayHome (the route component) stays mounted as the parent: it
 * computes the whole model ONCE (buildToday / buildGlanceItems / buildActionRows /
 * roleCopy), publishes the `todayRouteContextUpdated` context event, and passes the
 * model down. This component duplicates ZERO data logic and never reads
 * PageData/Auth itself — so it imports nothing from TodayHome (also avoids a circular
 * import once TodayHome renders it).
 *
 * PROP CONTRACT (Wave-2 wiring — every value computed by TodayHome):
 *   today        buildToday() result:
 *                { headline, subhead, sheetTitle, sheetHint, status, primaryAction,
 *                  path, icon (lucide component),
 *                  tone: 'danger'|'warning'|'primary'|'success'|'muted' }
 *                The action sheet's copy (sheetTitle / sheetHint / primaryAction /
 *                path / status / tone) travels INSIDE `today`, exactly as in the
 *                desktop model — there is no separate `sheet` prop.
 *   glanceItems  buildGlanceItems() result: [{ label, value, path, tone }] (2-3 items;
 *                counts arrive pre-formatted, e.g. "3 to review")
 *   rows         buildActionRows() result: [{ id, label, meta, detail, actionLabel,
 *                  path, done?, loading?, disabled?, disabledReason?, tone }]
 *   live         boolean — TodayHome's `live` fold (mock/error/loading); drives the
 *                'Retry needed' pill next to the role pill
 *   role         TodayHome's roleCopy (ROLE_COPY[roleKind]):
 *                { label, primaryAction, path, icon }
 *   loading      boolean — live-data-not-ready (TodayHome's hasTodayLoading); skeleton gate
 *   isFetching   boolean — background refetch signal; drives the Updating pill
 *   routingPath  string|null — TodayHome's routingPath (opening-feedback state)
 *   onAction     (path) => void — TodayHome's handleAction (sets routingPath, then
 *                navigates after its route-feedback delay)
 *   onRefresh    async () => void — pull-to-refresh handler
 */

// Canonical mobile tones for the model's tone names. Same names the desktop
// statusClass map consumes; hues are the mobile canon (MobileEmergency avatar
// palette): danger = destructive film (never brand red), warning amber,
// primary sky, success emerald, muted neutral.


// Layout-shaped load scaffold: mirrors the final page 1:1 (hero bars, glance tile
// grid, sheet panel with CTA bar + row rhythm + hairline inset) so the real content
// REPLACES it in place with zero layout jump — no entrance motion, the skeleton holds
// the layout and content materializes where it already sat. Apple/iOS loading model.
const MobileTodaySkeleton = ({adaptiveTablet=false,desktop=false,weekdayTitle}) => (
    <div className={adaptiveTablet ? "tablet-today-layout" : "today-single-lane ds-section-stack"} role="status" aria-label="Loading today" data-today-loading>
      <div className="today-single-lane ds-section-stack" aria-hidden="true">
        <section data-mobile-canvas-gutter className="px-4" data-today-hero>
          <div className="today-heading-row">
            <span className="h-4 w-28 rounded-pill bg-muted/25 shimmer" />
            <h1 data-today-page-title data-navbar-title={desktop ? "true" : undefined} className={`today-page-title ${COMPACT_DISPLAY_HEADLINE}`}>{weekdayTitle}</h1>
          </div>
          <div className={`today-hero-value ${COMPACT_DISPLAY_HEADLINE}`}>
            <span className="today-hero-number rounded-inner bg-muted/25 shimmer" style={{width:'.62em',height:'.85em'}}/>
            <span className="today-hero-label flex flex-col gap-2" style={{width:'5.7em'}}>
              <span className="h-[.72em] w-full rounded-pill bg-muted/25 shimmer"/>
              <span className="h-[.72em] w-3/4 rounded-pill bg-muted/20 shimmer"/>
            </span>
          </div>
          <div className="today-primary-action flex w-full items-center gap-3 p-3.5">
            <span className="h-11 w-11 shrink-0 rounded-pill bg-muted/25 shimmer" />
            <span className="h-4 w-36 rounded-pill bg-muted/25 shimmer"/>
            <span className="ml-auto h-9 w-9 rounded-pill bg-muted/20 shimmer"/>
          </div>
        </section>
        <section data-mobile-canvas-gutter data-today-glance className={`px-4 ${!adaptiveTablet ? "ds-focus-section" : ""}`}>
          <div className="grid grid-cols-2 ds-related-grid">
            {[0,1].map(tile=><div key={tile} className="surface-card today-metric-tile flex flex-col gap-2">
              <span className="h-3 w-3/5 rounded-pill bg-muted/25 shimmer"/>
              <span className="h-9 w-2/5 rounded-pill bg-muted/25 shimmer"/>
              <span className="h-3 w-1/3 rounded-pill bg-muted/15 shimmer"/>
            </div>)}
          </div>
        </section>
      </div>
    </div>
);

// One verified recommendation = one visible row and one direct action.
// A permission blocker remains readable, without offering a dead button.
const MobileTodayActionRow = ({ row, onNavigate, routingPath }) => {
    const Icon = row.disabled ? LockKeyhole : Activity;
    const isOpening = Boolean(row.path) && routingPath === row.path;
    const inner = <><span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-pill identity-orb ${toneClass[row.tone] || toneClass.muted}`}><Icon className="h-4 w-4" aria-hidden="true"/></span>
      <span className="min-w-0 flex-1"><span className="block break-words text-[15px] font-medium leading-5 text-foreground">{row.label}</span>
      {row.disabled && <span className="text-meta mt-1 block break-words text-muted-foreground">{row.disabledReason}</span>}</span></>;
    return <div data-mobile-today-row={row.id} data-state={row.disabled?'unavailable':isOpening?'opening':'idle'} aria-disabled={row.disabled ? 'true' : undefined}>
      {row.disabled ? <div role="status" className="flex min-h-[62px] items-center gap-3 py-2">{inner}</div>
       : <TapButton onClick={()=>onNavigate?.(row.path)} disabled={Boolean(routingPath)} aria-busy={isOpening||undefined}
           aria-label={row.actionLabel||row.label} className="flex min-h-[62px] w-full items-center gap-3 rounded-inner py-2 text-left hover:bg-foreground/[0.05]">
           {inner}<span className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-pill bg-foreground/[0.08] px-3 text-xs font-semibold">{isOpening?<Loader2 className="h-3.5 w-3.5 animate-spin"/>:null}{row.actionLabel||'Review'}</span>
         </TapButton>}
    </div>;
};

export const MobileToday = ({
    adaptiveTablet = false,
    desktop = false,
    weekdayTitle,
    today,
    glanceItems = [],
    metricCards = null,
    quickActions = [],
    invitationContent = null,
    rows = [],
    readinessRecommendation = null,
    live = false,
    role,
    loading = false,
    isFetching = false,
    routingPath = null,
    routingIntent = null,
    refreshing = false,
    onAction,
    onRefresh,
}) => {
    // Forced skeleton on every mount (canon useSkeletonWarmup): guarantees a
    // skeleton-first load on cached bottom-nav navigation, not just on refresh.
    const warmingUp = useSkeletonWarmup();
    const [recommendationsExpanded, setRecommendationsExpanded] = useState(false);
    const frameRef = useRef(null);
    const [splitWidth, setSplitWidth] = useState(desktop);
    useLayoutEffect(() => {
        if (!adaptiveTablet || !frameRef.current) { setSplitWidth(false); return; }
        const node = frameRef.current;
        const sync = () => setSplitWidth(node.clientWidth >= 720);
        sync();
        const observer = typeof ResizeObserver === 'function' ? new ResizeObserver(sync) : null;
        observer?.observe(node);
        window.addEventListener('resize', sync);
        return () => { observer?.disconnect(); window.removeEventListener('resize', sync); };
    }, [adaptiveTablet]);
    const splitToday = adaptiveTablet && splitWidth;
    const { triggerFromEvent } = useFeedback({optional:desktop});

    // Skeleton while warming up OR while the parent's live data is still pending.
    // When it clears, the whole dashboard swaps in a single commit — no top-to-bottom
    // assemble, no entrance motion; the skeleton already held the exact layout.
    const showSkeleton = (!desktop && warmingUp) || Boolean(loading) || !today;

    const handleNavigate = useCallback((event, path, item) => {
        if (!path) return;
        triggerFromEvent(event, { variant: FEEDBACK_TYPES.CLICK, haptic: true, sound: true });
        if (item) onAction?.(path, {requestScope:item.requestScope, source:item.label});
        else onAction?.(path);
    }, [onAction, triggerFromEvent]);

    const hero = today || {};
    const HeroIcon = hero.icon || Activity;
    const headline = splitTodayCount(hero.headline);
    const signalInk = TODAY_SIGNAL_INK[hero.tone] || TODAY_SIGNAL_INK.muted;
    const primaryOpening = Boolean(hero.path) && routingPath === hero.path && (!routingIntent || routingIntent === 'primary');
    const openPrimary = () => hero.requestScope ? onAction?.(hero.path, {requestScope:hero.requestScope,source:'primary'}) : onAction?.(hero.path);
    const primaryLabel = hero.primaryAction === 'Review' && hero.path === '/emergencies' ? 'Review requests' : hero.primaryAction;
    const presentation = getTodayRecommendationPresentation({ hero, rows, quickActions, glanceItems, metricCards, readinessRecommendation });
    const primaryCard = (
        <TapButton
            onClick={openPrimary}
            disabled={!hero.path || Boolean(routingPath)}
            data-state={primaryOpening ? 'opening' : 'idle'}
            aria-label={primaryLabel}
            aria-busy={primaryOpening || undefined}
            data-today-primary-action
            data-today-urgent={hero.tone === 'danger' && !primaryOpening ? 'true' : undefined}
            className="group today-primary-action flex min-h-[72px] w-full items-center gap-3 rounded-card p-3.5 text-left text-foreground disabled:opacity-60"
        >
            <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-pill today-primary-iconwell ${toneClass[hero.tone] || toneClass.muted}`}>
                <SpatialDestinationGlyph path={hero.path} size={40} fallback={HeroIcon}/>
            </span>
            <span className="min-w-0 flex-1">
                <span className="block today-primary-caption text-foreground">{primaryLabel}</span>
            </span>
            <span className="today-primary-arrow flex h-9 w-9 shrink-0 items-center justify-center rounded-full">{primaryOpening ? <Loader2 data-today-primary-spinner aria-hidden="true" className="h-4 w-4 animate-spin motion-reduce:animate-none" /> : <ArrowRight aria-hidden="true" className="h-4 w-4" />}</span>
        </TapButton>
    );
    const extraActions = presentation.shortcuts;
    const recommendedRows = [presentation.proactive, ...presentation.recommendations].filter(Boolean);

    const heroContent = (
<section data-mobile-canvas-gutter className="px-4" data-today-hero data-today-tone={hero.tone}>
                                    <div className="today-heading-row">
                                        <div className="today-heading-status">
                                        <SignalEyebrow quiet marker="dot" label={hero.status} icon={HeroIcon} className={`today-signal-eyebrow inline-flex items-center gap-2 text-xs font-semibold ${signalInk}`} onActivate={live&&hero.path&&hero.tone!=='muted'?openPrimary:undefined} actionLabel={hero.primaryAction} disabled={Boolean(routingPath)}/>
                                        {/* Background-refetch feedback: the parent keeps placeholder
                                            data on screen while refetching, so `loading` stays false —
                                            `isFetching` is the only signal. Hidden under the skeleton,
                                            which already communicates load. Anchored to the status row
                                            so its appearance never shifts layout. */}
                                        <span className="today-update-slot" data-updating={Boolean(isFetching || refreshing)}>{(isFetching || refreshing) && <UpdatingPill />}</span>
                                        </div>
                                        <h1 data-today-page-title data-navbar-title={desktop ? "true" : undefined} aria-hidden={desktop ? true : undefined} className={`today-page-title ${COMPACT_DISPLAY_HEADLINE}`}>{weekdayTitle}</h1>
                                    </div>
                                    <h2 aria-label={hero.headline} className={"today-hero-value " + (desktop ? DESKTOP_DISPLAY_HEADLINE : COMPACT_DISPLAY_HEADLINE)}>
                                        {headline.count !== null ? <><ExpressiveNumber data-today-hero-number data-count-digits={headline.count.length} className={`today-hero-number ${signalInk}`} value={headline.count}/><span className="today-hero-label">{headline.label}</span></> : <span className="today-hero-label today-hero-solo">{headline.label}</span>}
                                    </h2>
                                    {presentation.subhead && <p className="mt-2 text-sm leading-6 text-muted-foreground">{presentation.subhead}</p>}
                                    {!live && <div className="mt-4 flex flex-wrap gap-2">
                                            <span className="surface-card rounded-pill px-3 py-1.5 text-xs font-medium text-muted-foreground">
                                                Retry needed
                                            </span>
                                            {onRefresh && <button type="button" onClick={onRefresh} disabled={refreshing} className="rounded-pill surface-control px-3 py-2 text-xs font-semibold" aria-busy={refreshing || undefined}>{refreshing ? 'Refreshing…' : 'Try again'}</button>}
                                        </div>}
                                    {primaryCard}
                                </section>
    );
    const recommendationContent = recommendedRows.length > 0 && (
        <section data-mobile-canvas-gutter className="px-4 today-recommendations" data-today-recommendations aria-label="Recommendations">
          <div data-today-readiness-recommendation={recommendedRows[0].id==='ivi-staffing'?true:undefined}>
            <MobileTodayActionRow row={recommendedRows[0]} onNavigate={onAction} routingPath={routingPath}/>
          </div>
          {recommendedRows.length > 1 && <>
            <TapButton aria-expanded={recommendationsExpanded} aria-controls="today-recommendation-details" data-today-recommendation-toggle
                onClick={()=>setRecommendationsExpanded(value=>!value)}
                className="flex min-h-11 w-full items-center gap-2 rounded-inner py-2 text-sm font-semibold hover:bg-foreground/[0.05]">
              {recommendationsExpanded ? 'Show less' : `See all (${recommendedRows.length})`}<ChevronDown aria-hidden="true" className={`ml-auto h-4 w-4 transition-transform ${recommendationsExpanded?'rotate-180':''}`}/>
            </TapButton>
            <div id="today-recommendation-details" hidden={!recommendationsExpanded} inert={!recommendationsExpanded}>
                {recommendedRows.slice(1).map(row=><MobileTodayActionRow key={row.id} row={row} onNavigate={onAction} routingPath={routingPath}/>)}
            </div>
          </>}
        </section>
    );

    const visibleCards = presentation.glance;
    const glanceContent = (
visibleCards.length > 0 && <section data-mobile-canvas-gutter className={`px-4 ${!adaptiveTablet ? "ds-focus-section" : ""}`} data-today-glance>
                                    <div className="grid grid-cols-2 ds-related-grid">
                                        {visibleCards.map((item) => (
                                            <MobileGlanceTile
                                                key={item.label}
                                                item={item}
                                                onPress={handleNavigate}
                                                routingPath={routingIntent && routingIntent !== item.label ? null : routingPath}
                                                navigationPending={Boolean(routingPath)}
                                                toneClassMap={toneClass}
                                                dataAttr="data-mobile-today-glance"
                                                variant="signal"
                                            />
                                        ))}
                                    </div>
                                </section>
    );

    const shortcutsContent = extraActions.length > 0 && <div className="px-4" data-mobile-canvas-gutter><TodayQuickActions items={extraActions} routingPath={routingPath} onAction={onAction} /></div>;
    const content = (
            <MobilePageShell
                animatePageLoad={false}
                fillViewport={adaptiveTablet}
                contentClassName={`relative min-h-[calc(100dvh-3rem)] overflow-hidden px-0 pb-32 ${adaptiveTablet ? "pt-5" : "pt-8"} text-foreground`}
            >
                <div ref={frameRef} data-today-content-frame className={adaptiveTablet?"relative z-10 tablet-today-container":"relative z-10"}>
                    {showSkeleton ? (
                        <MobileTodaySkeleton adaptiveTablet={adaptiveTablet} desktop={desktop} weekdayTitle={weekdayTitle} />
                    ) : (
                        <div className={adaptiveTablet?"tablet-today-layout":"space-y-8 md:grid md:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] md:items-start md:space-y-0"}>
                            <div data-today-split={splitToday?true:undefined} className={adaptiveTablet?"tablet-today-content space-y-8":"space-y-8 md:space-y-6"}>
                                {splitToday ? <>
                                    <div data-today-left-pane className="tablet-today-pane">
                                        <div className="tablet-today-pane-content today-left-lane ds-section-stack">{heroContent}{glanceContent}</div>
                                    </div>
                                    <div data-today-right-pane className="tablet-today-pane">
                                        <div className="tablet-today-pane-content today-right-lane ds-section-stack">{shortcutsContent}{recommendationContent}{invitationContent}</div>
                                    </div>
                                </> : <div className="today-single-lane ds-section-stack">{heroContent}{glanceContent}{shortcutsContent}{recommendationContent}{invitationContent}</div>}
                            </div>

                        </div>
                    )}
                </div>
            </MobilePageShell>
    );
    return desktop ? content : <PullToRefresh onRefresh={onRefresh}>{content}</PullToRefresh>;
};

export default MobileToday;
