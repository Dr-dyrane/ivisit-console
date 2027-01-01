'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Download, X, Smartphone } from 'lucide-react';
import { Button } from '../ui/button';
import { InstallGuidance } from './InstallGuidance';

const SEEN = 'ivisit_console_install_seen';
const DISMISSED = 'ivisit_install_dismissed';
let seenThisSession = false;
const alreadySeen = () => {
    try { return seenThisSession || Boolean(localStorage.getItem(SEEN) || localStorage.getItem(DISMISSED)); }
    catch { return seenThisSession; }
};
const markSeen = () => {
    seenThisSession = true;
    try { localStorage.setItem(SEEN, 'true'); } catch { /* no nagging within this session */ }
};

// Mounted only on the authenticated Today route, never on signup/sign-in.
export const InstallPrompt = ({ canInstall, mode = canInstall ? 'native' : null, onInstall, onDismiss, pending }) => {
    const [isVisible, setIsVisible] = useState(false);
    const [hasBlockingSurface, setHasBlockingSurface] = useState(true);
    const [documentVisible, setDocumentVisible] = useState(() => document.visibilityState !== 'hidden');
    const reduceMotion = useReducedMotion();
    const supported = mode === 'native' || mode === 'ios';

    useEffect(() => {
        const syncBlockingSurface = () => {
            const surface = document.querySelector(
                '[role="dialog"][aria-modal="true"], [data-filter-sheet-shell="true"], [data-modal-shell="true"]'
            );
            setHasBlockingSurface(Boolean(surface || document.activeElement?.matches('input,textarea,[contenteditable="true"],select')));
        };
        const visibility = () => setDocumentVisible(document.visibilityState !== 'hidden');
        syncBlockingSurface();
        const observer = new MutationObserver(syncBlockingSurface);
        observer.observe(document.body, {
            attributes: true, childList: true, subtree: true,
            attributeFilter: ['role', 'aria-modal', 'data-filter-sheet-shell', 'data-modal-shell']
        });
        document.addEventListener('focusin', syncBlockingSurface);
        document.addEventListener('focusout', syncBlockingSurface);
        document.addEventListener('visibilitychange', visibility);
        return () => {
            observer.disconnect();
            document.removeEventListener('focusin', syncBlockingSurface);
            document.removeEventListener('focusout', syncBlockingSurface);
            document.removeEventListener('visibilitychange', visibility);
        };
    }, []);

    useEffect(() => {
        if (!supported || hasBlockingSurface || !documentVisible || alreadySeen()) return undefined;
        const timer = setTimeout(() => {
            markSeen();
            setIsVisible(true);
        }, 30000);
        return () => clearTimeout(timer);
    }, [supported, hasBlockingSurface, documentVisible]);

    // A later operational dialog takes precedence. Settings retains the install entry.
    useEffect(() => {
        if (hasBlockingSurface || !documentVisible || !supported) setIsVisible(false);
    }, [hasBlockingSurface, documentVisible, supported]);

    const handleDismiss = () => {
        markSeen();
        setIsVisible(false);
        onDismiss?.();
    };
    const handleInstall = async () => {
        await onInstall();
        handleDismiss();
    };

    return (
        <AnimatePresence>
            {isVisible && !hasBlockingSurface && documentVisible && supported && (
                <motion.div
                    initial={reduceMotion ? false : { y: 12, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={reduceMotion ? { opacity: 0 } : { y: 12, opacity: 0 }}
                    transition={{ duration: reduceMotion ? 0 : 0.2 }}
                    className="fixed bottom-24 left-4 right-4 z-50 md:bottom-4 md:left-auto md:right-4 md:max-w-sm"
                    role="region" aria-label="Install iVisit"
                >
                    <div className="relative rounded-card popover-glass p-4">
                        <button onClick={handleDismiss} disabled={pending}
                            className="absolute right-2 top-2 flex min-h-11 min-w-11 items-center justify-center rounded-button transition-colors hover:bg-foreground/[0.055] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/20"
                            aria-label="Dismiss install prompt">
                            <X className="h-4 w-4 text-muted-foreground" />
                        </button>
                        <div className="flex items-start gap-3">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-icon bg-foreground/[0.055] text-foreground dark:bg-white/[0.07]">
                                <Smartphone className="h-6 w-6" aria-hidden="true" />
                            </div>
                            <div className="min-w-0 flex-1">
                                <h3 className="mb-3 pr-9 text-base font-semibold text-foreground">Install iVisit</h3>
                                {mode === 'ios' ? <InstallGuidance mode={mode} /> :
                                    <Button size="sm" onClick={handleInstall} disabled={pending} className="min-h-11 gap-2">
                                        <Download className="h-4 w-4" aria-hidden="true" />{pending ? 'Opening...' : 'Install'}
                                    </Button>}
                                <Button size="sm" variant="ghost" onClick={handleDismiss} disabled={pending} className="min-h-11 px-3">Not now</Button>
                            </div>
                        </div>
                    </div>
                </motion.div>
            )}
        </AnimatePresence>
    );
};

export default InstallPrompt;
