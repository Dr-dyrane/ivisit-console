import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { useFeedback } from '../../hooks/useFeedback';
import { FEEDBACK_TYPES } from '../../contexts/FeedbackContext';
import { mobileMotion } from './mobileMotion';
import { useScrollCooldown } from './useScrollCooldown';

/**
 * MobileKPIStrip
 * A sticky top bar for mobile that shows 3 essential KPIs
 * Canon #10: Dashboard = Control
 * Canon #29: Ruthless Hierarchy
 */
export const MobileKPIStrip = ({
    kpis,
    onKpiClick,
    activeKpi,
    interactive = true,
    ariaLabel = 'Key performance indicators',
    animateOnMount = true,
    loading = false,
    loadingCount = 4,
    preserveActiveKpiIds = [],
    wrap = false,
    dataAttr = null,
}) => {
    const reduceMotion = useReducedMotion();
    const { isScrolling, isScrollCooldownActive, bind } = useScrollCooldown(180);
    const allKpis = kpis || [];
    const { triggerFromEvent } = useFeedback();
    const hasAllOption = allKpis.some((kpi) => kpi.id === 'all');

    const handleKpiClick = (event, kpi) => {
        const isReapply = activeKpi === kpi.id;
        const hasHandler = typeof onKpiClick === 'function';
        if (hasHandler) {
            if (isReapply && hasAllOption && kpi.id !== 'all' && !preserveActiveKpiIds.includes(kpi.id)) onKpiClick('all');
            else onKpiClick(kpi.id);
        }
        if (!hasHandler) return;
        triggerFromEvent(event, {
            variant: isReapply ? FEEDBACK_TYPES.INFO : FEEDBACK_TYPES.SUCCESS,
            color: kpi.color || 'hsl(var(--spark))',
            haptic: true,
            sound: true
        });
    };

    const mountMotion = !animateOnMount
        ? { initial: false, animate: { opacity: 1, y: 0 }, transition: { duration: 0 } }
        : reduceMotion
        ? { initial: false, animate: { opacity: 1, y: 0 }, transition: { duration: 0 } }
        : { initial: { opacity: 0.98, y: -4 }, animate: { opacity: 1, y: 0 }, transition: mobileMotion.reveal };

    if (loading) {
        return (
            <div data-kpi-strip data-kpi-wrap={wrap} className="sticky top-0 z-40 w-full px-4 py-3 shadow-none relative overflow-hidden">
                <div data-kpi-scroll-rail className={wrap?"flex flex-wrap gap-2":"flex gap-2 overflow-hidden"}>
                    {Array.from({ length: Math.max(1, loadingCount) }).map((_, idx) => (
                        <div key={idx} className="h-9 w-24 rounded-pill bg-muted/20 shrink-0" />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <motion.div
            initial={mountMotion.initial}
            animate={mountMotion.animate}
            transition={mountMotion.transition}
            data-kpi-strip
            data-kpi-wrap={wrap}
            className="sticky top-0 z-40 w-full px-4 py-3 shadow-none relative overflow-hidden"
        >
            {/* Rail: overflow-x, hidden scrollbars, same height */}
            <div
                data-kpi-scroll-rail
                data-kpi-scrolling={isScrolling}
                className={wrap?"flex flex-wrap gap-1.5":"flex gap-2 overflow-x-auto no-scrollbar"}
                role={interactive ? undefined : 'list'}
                aria-label={interactive ? undefined : ariaLabel}
                {...bind}
            >
                {allKpis.map((kpi, idx) => {
                    const isActive = activeKpi === kpi.id;
                    const hasCount = kpi.value !== undefined && kpi.value !== null && kpi.value !== '';
                    const chipColor = kpi.color || 'hsl(var(--primary))';
                    const Chip = interactive ? motion.button : motion.div;
                    const IdentityIcon = kpi.icon;
                    // Compact state CHIP (rounded-pill): dot + label + count.
                    // Active = a subtle TINT of the chip's OWN status hue (borderless fill,
                    // no brand-red): "Needs attention" reads red, "Available" reads emerald,
                    // the neutral "All"/"Staff" chip stays muted — active hue matches meaning.
                    // Label stays text-foreground so contrast holds on every hue + both themes.
                    // Replaces the old stat-rectangle — Mobile DS "state filter = chip row".
                    return (
                        <Chip
                            key={kpi.id || idx}
                            {...(interactive ? { type: 'button' } : { role: 'listitem' })}
                            whileTap={interactive ? { scale: 0.96 } : undefined}
                            transition={mobileMotion.quick}
                            onClick={!interactive ? undefined : (event) => {
                                // Native panning cancels taps; the synchronous guard also
                                // blocks a synthesized pointer click after a swipe. Keyboard
                                // activation remains available during scroll.
                                if (event.detail !== 0 && isScrollCooldownActive()) return;
                                handleKpiClick(event, kpi);
                            }}
                            aria-pressed={interactive ? isActive : undefined}
                            data-state={isActive ? 'selected' : 'idle'}
                            data-kpi-chip={interactive ? true : undefined}
                            {...(dataAttr ? { [dataAttr]: kpi.id } : {})}
                            className={`shrink-0 flex items-center rounded-pill ${wrap?'gap-1.5 px-2.5':'gap-2 px-3.5'} py-2 text-[12px] font-semibold whitespace-nowrap transition-[background,transform] duration-200 ease-out ${isActive
                                ? 'text-foreground'
                                : 'surface-control text-muted-foreground backdrop-blur-xl active:bg-foreground/[0.1]'
                                }`}
                            style={{
                                WebkitTapHighlightColor: 'transparent',
                                ...(isActive ? { backgroundImage: `linear-gradient(145deg, color-mix(in srgb, ${chipColor} 24%, transparent), color-mix(in srgb, ${chipColor} 9%, transparent))` } : null)
                            }}
                        >
                            {IdentityIcon ? <IdentityIcon data-kpi-identity className="h-3.5 w-3.5 shrink-0" style={{color:chipColor}} aria-hidden="true"/> : !isActive && (
                                <span
                                    className="h-1.5 w-1.5 shrink-0 rounded-pill"
                                    style={{ backgroundColor: chipColor }}
                                    aria-hidden="true"
                                />
                            )}
                            <span className="leading-none">{kpi.label}</span>
                            {hasCount && (
                                <span className={`leading-none tabular-nums font-dashboard-numbers ${isActive ? 'opacity-90' : 'text-foreground'}`}>
                                    {kpi.value}
                                </span>
                            )}
                        </Chip>
                    );
                })}
            </div>
        </motion.div>
    );
};
