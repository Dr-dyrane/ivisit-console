/**
 * @fileoverview usePWA - Progressive Web App management hook
 * 
 * @description
 * Hook for managing PWA features:
 * - Installation prompt detection and triggering
 * - Online/offline status monitoring
 * - Service worker update detection and application
 * 
 * @features
 * - canInstall: Whether PWA install prompt is available
 * - isInstalled: Whether app is running as installed PWA
 * - isOnline: Current network status
 * - updateAvailable: Whether a new version is ready
 * 
 * @usage
 * const { canInstall, promptInstall, isOnline, updateAvailable, applyUpdate } = usePWA();
 * 
 * @rollback
 * To revert: git checkout HEAD~1 -- src/hooks/usePWA.js
 * 
 * @author iVisit Console Team
 * @version 1.0.0
 * @since 2026-02-02
 */

import { useState, useEffect, useCallback, useRef } from 'react';

/**
 * usePWA - Progressive Web App management hook
 * 
 * @returns {Object} PWA state and actions
 * @returns {boolean} canInstall - Whether install prompt is available
 * @returns {boolean} isInstalled - Whether running as PWA
 * @returns {Function} promptInstall - Trigger install prompt
 * @returns {boolean} isOnline - Network status
 * @returns {boolean} updateAvailable - New version ready
 * @returns {Function} applyUpdate - Apply pending update
 * @returns {Function} dismissUpdate - Dismiss update notification
 */
export const isStandalonePWA = () =>
    navigator.standalone === true || Boolean(window.matchMedia?.('(display-mode: standalone)').matches);

export const isIOSDevice = () =>
    /iPad|iPhone|iPod/i.test(navigator.userAgent) ||
    (/Mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1);

export const usePWA = () => {
    const [installPrompt, setInstallPrompt] = useState(null);
    const [isInstalled, setIsInstalled] = useState(isStandalonePWA);
    const installPromptRef = useRef(null);
    const [isPromptingInstall, setIsPromptingInstall] = useState(false);
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [updateAvailable, setUpdateAvailable] = useState(false);
    const [waitingWorker, setWaitingWorker] = useState(null);
    const applyRequestedRef = useRef(false);

    // Handle beforeinstallprompt event
    useEffect(() => {
        const handleBeforeInstall = (e) => {
            e.preventDefault();
            if (isStandalonePWA()) return;
            installPromptRef.current = e;
            setInstallPrompt(e);
        };

        const handleAppInstalled = () => {
            installPromptRef.current = null;
            setInstallPrompt(null);
            setIsInstalled(true);
            // Track installation
            if (window.posthog) {
                window.posthog.capture('pwa_installed');
            }
        };

        const media = window.matchMedia?.('(display-mode: standalone)');
        const syncStandalone = () => {
            if (isStandalonePWA()) {
                installPromptRef.current = null;
                setInstallPrompt(null);
                setIsInstalled(true);
            }
        };
        media?.addEventListener?.('change', syncStandalone);
        window.addEventListener('pageshow', syncStandalone);

        window.addEventListener('beforeinstallprompt', handleBeforeInstall);
        window.addEventListener('appinstalled', handleAppInstalled);

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
            window.removeEventListener('appinstalled', handleAppInstalled);
            media?.removeEventListener?.('change', syncStandalone);
            window.removeEventListener('pageshow', syncStandalone);
        };
    }, []);

    // Handle online/offline status
    useEffect(() => {
        const handleOnline = () => setIsOnline(true);
        const handleOffline = () => setIsOnline(false);

        window.addEventListener('online', handleOnline);
        window.addEventListener('offline', handleOffline);

        return () => {
            window.removeEventListener('online', handleOnline);
            window.removeEventListener('offline', handleOffline);
        };
    }, []);

    // Updates must never interrupt an active signup, sign-in, or other form.
    // In particular, the initial installation claims the fresh page but
    // does not need to reload the bundle that has just started.
    useEffect(() => {
        if (!('serviceWorker' in navigator)) return undefined;
        const workers = navigator.serviceWorker;
        let active = true;
        let registration;
        let hadController = Boolean(workers.controller);
        let refreshing = false;

        const onUpdateFound = () => {
            const newWorker = registration?.installing;
            if (!newWorker) return;
            const onStateChange = () => {
                if (active && newWorker.state === 'installed' && workers.controller) {
                    setUpdateAvailable(true);
                    setWaitingWorker(newWorker);
                }
            };
            newWorker.addEventListener('statechange', onStateChange);
        };

        const onControllerChange = () => {
            if (!workers.controller) return;
            if (applyRequestedRef.current && !refreshing) {
                refreshing = true;
                window.location.reload();
                return;
            }
            if (hadController) {
                // Another tab or a previous worker may activate an update.
                // Let the operator choose when to reload instead of resetting
                // the active form underneath them.
                setWaitingWorker(null);
                setUpdateAvailable(true);
            }
            hadController = true;
        };
        workers.addEventListener('controllerchange', onControllerChange);
        workers.ready.then((readyRegistration) => {
            if (!active || !readyRegistration) return;
            registration = readyRegistration;
            if (registration.waiting && workers.controller) {
                setWaitingWorker(registration.waiting);
                setUpdateAvailable(true);
            }
            registration.addEventListener('updatefound', onUpdateFound);
            onUpdateFound();
        }).catch(() => { /* Service workers are optional for online use. */ });

        return () => {
            active = false;
            workers.removeEventListener('controllerchange', onControllerChange);
            registration?.removeEventListener('updatefound', onUpdateFound);
        };
    }, []);

    // Native prompts are single-use, including dismissal or failure.
    const promptInstall = useCallback(async () => {
        const event = installPromptRef.current;
        if (!event || isStandalonePWA()) return false;
        installPromptRef.current = null;
        setIsPromptingInstall(true);
        try {
            await event.prompt();
            const { outcome } = await event.userChoice;
            window.posthog?.capture('pwa_install_prompt_response', { outcome });
            return outcome === 'accepted';
        } catch (error) {
            console.error('Install prompt error:', error);
            return false;
        } finally {
            // Do not discard a new event if the browser has already provided one.
            setInstallPrompt(current => current === event ? null : current);
            setIsPromptingInstall(false);
        }
    }, []);

    // Apply pending update
    const applyUpdate = useCallback(() => {
        if (!updateAvailable) return;
        applyRequestedRef.current = true;
        if (waitingWorker?.state === 'installed') {
            waitingWorker.postMessage({ type: 'SKIP_WAITING' });
        } else {
            // The new controller may already be active in another tab.
            window.location.reload();
        }
    }, [waitingWorker, updateAvailable]);

    // Dismiss update notification
    const dismissUpdate = useCallback(() => {
        setUpdateAvailable(false);
    }, []);

    return {
        // Installation
        canInstall: !!installPrompt && !isInstalled,
        installMode: isInstalled ? null : installPrompt ? 'native' :
            isIOSDevice() ? 'ios' :
            /Chrome|Chromium|Edg/i.test(navigator.userAgent) ? 'browser' : null,
        isPromptingInstall,
        isInstalled,
        promptInstall,

        // Network
        isOnline,

        // Updates
        updateAvailable,
        applyUpdate,
        dismissUpdate
    };
};

export default usePWA;
