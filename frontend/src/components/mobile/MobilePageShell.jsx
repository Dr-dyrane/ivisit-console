import React from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { MobileErrorBoundary } from './MobileErrorBoundary';
import { mobileMotion } from './mobileMotion';

/**
 * MobilePageShell
 * Shared structural shell for all mobile pages:
 * - sticky KPI strip slot
 * - unified content padding/rhythm
 */
export const MobilePageShell = ({
    kpiStrip,
    children,
    contentClassName = 'pt-4 pb-4 text-foreground',
    animatePageLoad = false,
    fillViewport = false,
}) => {
    const reduceMotion = useReducedMotion();
    // AppShell owns fixed-chrome clearances. The old full-viewport minimum and
    // 128px page tail were compensating for the floating dock a second time.
    const compactContentClass=contentClassName.split(/\s+/).filter(token=>token!=='pb-32'&&token!=='pb-4'&&token!=='min-h-[calc(100dvh-3rem)]').join(' ');
    const pageLoadMotion = reduceMotion
        ? { initial: false, animate: { opacity: 1 }, transition: { duration: 0 } }
        : {
            initial: { opacity: 0 },
            animate: { opacity: 1 },
            transition: { duration: 0.2, ease: mobileMotion.reveal.ease }
        };

    const pageSlots = (
        <>
            <div data-mobile-page-kpis className="contents">{kpiStrip}</div>
            <div
                data-mobile-page-content
                data-fill-tablet-viewport={fillViewport?true:undefined}
                className={`text-[13px] ${compactContentClass}`}
            >
                <MobileErrorBoundary>
                    {animatePageLoad ? (
                        <motion.div
                            initial={pageLoadMotion.initial}
                            animate={pageLoadMotion.animate}
                            transition={pageLoadMotion.transition}
                            style={{
                                //  willChange: reduceMotion ? 'auto' : 'opacity, transform',
                                // transformOrigin: '50% 12%'
                            }}
                        >
                            {children}
                        </motion.div>
                    ) : children}
                </MobileErrorBoundary>
            </div>
        </>
    );

    return (
        <div
            className="flex min-h-0 flex-col no-scrollbar"
            data-compact-size="phone"
        >
            {pageSlots}
        </div>
    );
};
