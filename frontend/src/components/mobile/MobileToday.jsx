import { ExpressiveNumber } from '../console/ExpressiveNumber';
import { SpatialDestinationGlyph } from '../console/SpatialDestinationGlyph';
import { SignalEyebrow, COMPACT_DISPLAY_HEADLINE, DESKTOP_DISPLAY_HEADLINE } from '../console/SignalPanel';
import React, { useCallback, useMemo, useState, useLayoutEffect, useRef } from 'react';
import { revealDisclosure } from '../../utils/revealDisclosure';
import { motion, useReducedMotion } from 'framer-motion';
import {
    Activity,
    ArrowRight,
    CheckCircle2,
    ChevronRight,
    CircleDashed,
    ChevronDown,
    Loader2,
    LockKeyhole,
} from 'lucide-react';
import { PullToRefresh } from './PullToRefresh';
import { MobilePageShell } from './MobilePageShell';
import { useFeedback } from '../../hooks/useFeedback';
import { FEEDBACK_TYPES } from '../../contexts/FeedbackContext';
import { mobileEasing } from './mobileMotion';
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

// Action row — expand-in-place disclosure (desktop DetailRow in mobile grammar; NOT a
// detail sheet — dashboards do not open record sheets). Row press is card-grade
// (0.988) and stays page-local (INFO feedback on onClick, not TapCard's pointerdown);
// the revealed action pill is the canon TapButton (control 0.96, CLICK feedback baked)
// with the same Loader2 + 'Opening...' feedback as every other route action.
// onNavigate takes the raw path; the pill only renders when the path exists.
const MobileTodayActionRow = ({ row, expanded, onToggle, onNavigate, routingPath }) => {
    const StatusIcon = row.loading ? Loader2 : row.disabled ? LockKeyhole : row.done ? CheckCircle2 : CircleDashed;
    const isOpening = Boolean(row.path) && routingPath === row.path;
    const rowState = row.disabled ? 'unavailable' : isOpening ? 'opening' : expanded ? 'expanded' : 'idle';
    const tone = toneClass[row.tone] || toneClass.muted;

    return (
        <div
            data-mobile-today-row={row.id}
            data-state={rowState}
            aria-disabled={row.disabled ? 'true' : undefined}
            className={row.disabled ? 'opacity-70' : undefined}
        >
            <motion.button
                type="button"
                whileTap={{ scale: 0.988 }}
                data-interactive-row
                onClick={(event) => onToggle(event, row.id)}
                aria-expanded={expanded}
                aria-label={`${row.label}: ${row.meta}${row.disabledReason ? `. ${row.disabledReason}` : ''}`}
                className="flex w-full items-center gap-3 rounded-inner px-2 py-3 text-left transition-colors active:bg-foreground/[0.06] dark:active:bg-white/[0.08]"
            >
                <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-pill identity-orb ${tone}`}>
                    <StatusIcon className={`h-4 w-4 ${row.loading ? 'animate-spin' : ''}`} />
                </span>
                <span className="min-w-0 flex-1">
                    <span className="block break-words text-[15px] font-medium leading-5 text-foreground">{row.label}</span>
                    <span className="text-meta mt-0.5 block break-words text-muted-foreground">{row.meta}</span>
                </span>
                <ChevronRight
                    className={`h-4 w-4 shrink-0 text-muted-foreground/60 transition-transform ${expanded ? 'rotate-90' : ''}`}
                />
            </motion.button>
            {expanded && (
                <motion.div
                    initial={{ opacity: 0, y: -4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18, ease: mobileEasing }}
                    className="px-2 pb-3 pl-14"
                >
                    <p className="text-xs leading-5 text-foreground/80">{row.detail}</p>
                    {row.disabledReason && (
                        <p className="mt-1.5 text-xs leading-5 text-muted-foreground">{row.disabledReason}</p>
                    )}
                    {row.path && row.actionLabel && !row.disabled && (
                        <TapButton
                            onClick={() => onNavigate?.(row.path)}
                            data-state={isOpening ? 'opening' : 'idle'}
                            aria-label={`${row.actionLabel}${isOpening ? ', opening' : ''}`}
                            className="mt-3 inline-flex min-h-[44px] items-center gap-2 rounded-pill bg-foreground/[0.08] px-4 text-xs font-semibold text-foreground transition-colors active:bg-foreground/[0.12] dark:bg-white/[0.10] dark:active:bg-white/[0.14]"
                        >
                            {isOpening ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ArrowRight className="h-3.5 w-3.5" />}
                            {isOpening ? 'Opening...' : row.actionLabel}
                        </TapButton>
                    )}
                </motion.div>
            )}
        </div>
    );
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
    const [expandedRow, setExpandedRow] = useState(null);
    const [recommendationsExpanded, setRecommendationsExpanded] = useState(false);
    const frameRef = useRef(null);
    const recommendationDetails = useRef(null);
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
    const reduceMotion = useReducedMotion();
    const { triggerFromEvent } = useFeedback({optional:desktop});

    // Skeleton while warming up OR while the parent's live data is still pending.
    // When it clears, the whole dashboard swaps in a single commit — no top-to-bottom
    // assemble, no entrance motion; the skeleton already held the exact layout.
    const showSkeleton = (!desktop && warmingUp) || Boolean(loading) || !today;

    // Desktop parity: an expanded id that no longer exists in the recomputed rows
    // (role/live flip) silently collapses instead of pointing at a ghost row.
    const activeExpandedRow = useMemo(() => (
        (rows.some((row) => row.id === expandedRow) || readinessRecommendation?.id===expandedRow) ? expandedRow : null
    ), [expandedRow, rows, readinessRecommendation]);
    React.useEffect(()=>{if(!readinessRecommendation && expandedRow==='ivi-staffing')setExpandedRow(null);},[readinessRecommendation,expandedRow]);

    const handleNavigate = useCallback((event, path, item) => {
        if (!path) return;
        triggerFromEvent(event, { variant: FEEDBACK_TYPES.CLICK, haptic: true, sound: true });
        if (item) onAction?.(path, {requestScope:item.requestScope, source:item.label});
        else onAction?.(path);
    }, [onAction, triggerFromEvent]);

    const handleToggleRow = useCallback((event, rowId) => {
        triggerFromEvent(event, { variant: FEEDBACK_TYPES.INFO, color: 'hsl(var(--foreground))', haptic: true, sound: true });
        setExpandedRow((current) => (current === rowId ? null : rowId));
    }, [triggerFromEvent]);

    const hero = today || {};
    const HeroIcon = hero.icon || Activity;
    const headline = splitTodayCount(hero.headline);
    const signalInk = TODAY_SIGNAL_INK[hero.tone] || TODAY_SIGNAL_INK.muted;
    const primaryOpening = Boolean(hero.path) && routingPath === hero.path && (!routingIntent || routingIntent === 'primary');
    const openPrimary = () => hero.requestScope ? onAction?.(hero.path, {requestScope:hero.requestScope,source:'primary'}) : onAction?.(hero.path);
    const primaryLabel = hero.primaryAction === 'Review' && hero.path === '/emergencies' ? 'Review requests' : hero.primaryAction;
    const presentation = getTodayRecommendationPresentation({ hero, rows, quickActions, glanceItems, readinessRecommendation });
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
    const additionalCards = presentation.recommendations.length;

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
    const recommendationContent = (
(additionalCards > 0 || presentation.proactive) && <section data-mobile-canvas-gutter className="px-4 today-recommendations" data-today-recommendations aria-label="Recommendations">
                                    <div data-today-stack-face className={`relative isolate ${!recommendationsExpanded && additionalCards > 0 ? (additionalCards > 1 ? 'mb-4' : 'mb-2') : ''}`}>
                                        {/* Actual layered card silhouettes, not a detached stripe. Opaque
                                            bases keep the existing translucent card film from showing the
                                            next layer through its face. Two restrained, inset steps at most. */}
                                        {!recommendationsExpanded && additionalCards > 1 && (
                                            <div data-today-stack-layer aria-hidden="true" className="pointer-events-none absolute inset-x-5 top-4 -bottom-4 rounded-card bg-background">
                                                <div className="h-full rounded-card bg-foreground/[0.045] dark:bg-white/[0.045]" />
                                            </div>
                                        )}
                                        {!recommendationsExpanded && additionalCards > 0 && (
                                            <div data-today-stack-layer aria-hidden="true" className="pointer-events-none absolute inset-x-2.5 top-2 -bottom-2 rounded-card bg-background">
                                                <div className="h-full rounded-card bg-foreground/[0.075] dark:bg-white/[0.10]" />
                                            </div>
                                        )}
                                        <div className="relative rounded-card surface-page-elevation today-recommendation-face">
                                    {presentation.proactive && <div className="px-4 py-2" data-today-readiness-recommendation>
                                        <MobileTodayActionRow row={presentation.proactive} expanded={activeExpandedRow === presentation.proactive.id} onToggle={handleToggleRow} onNavigate={onAction} routingPath={routingPath}/>
                                    </div>}
                                    {additionalCards > 0 && <><TapButton
                                        aria-expanded={recommendationsExpanded}
                                        aria-controls="today-recommendation-details"
                                        data-today-recommendation-toggle
                                        onClick={() => setRecommendationsExpanded(value => !value)}
                                        className="today-recommendation-toggle flex w-full items-center gap-2 text-sm font-semibold text-foreground"
                                    >
                                        {recommendationsExpanded ? 'Show less' : 'More recommendations'}
                                        {!recommendationsExpanded && additionalCards > 0 && <span className="tabular-nums text-muted-foreground">{additionalCards}</span>}
                                        <ChevronDown aria-hidden="true" className={`ml-auto h-4 w-4 transition-transform ${recommendationsExpanded ? 'rotate-180' : ''}`} />
                                    </TapButton>

                                    <motion.div
                                        id="today-recommendation-details"
                                        ref={recommendationDetails}
                                        onAnimationComplete={()=>{if(recommendationsExpanded) revealDisclosure(recommendationDetails.current);}}
                                        initial={false}
                                        animate={{height: recommendationsExpanded ? 'auto' : 0, opacity: recommendationsExpanded ? 1 : 0}}
                                        transition={{duration: reduceMotion ? 0 : 0.23, ease: mobileEasing}}
                                        aria-hidden={!recommendationsExpanded}
                                        inert={!recommendationsExpanded}
                                        className="overflow-hidden"
                                    >
                                        <div className="space-y-3 px-3 pb-1 pt-1">
                                            {presentation.recommendations.length > 0 && (
                                                <div className="px-1 py-1">
                                                    {presentation.recommendations.map((row) => (
                                                        <React.Fragment key={row.id}>
                                                            <MobileTodayActionRow row={row} expanded={activeExpandedRow === row.id} onToggle={handleToggleRow} onNavigate={onAction} routingPath={routingPath} />
                                                        </React.Fragment>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    </motion.div></>}
                                    </div></div>
                                </section>
    );

    const visibleCards = (metricCards ?? presentation.glance).slice(0,2);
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
