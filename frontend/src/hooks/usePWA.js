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
export const usePWA = () => {
    const [installPrompt, setInstallPrompt] = useState(null);
    const [isInstalled, setIsInstalled] = useState(false);
    const [isOnline, setIsOnline] = useState(navigator.onLine);
    const [updateAvailable, setUpdateAvailable] = useState(false);
    const [waitingWorker, setWaitingWorker] = useState(null);
    const applyRequestedRef = useRef(false);

    // Handle beforeinstallprompt event
    useEffect(() => {
        const handleBeforeInstall = (e) => {
            e.preventDefault();
            setInstallPrompt(e);
        };

        const handleAppInstalled = () => {
            setInstallPrompt(null);
            setIsInstalled(true);
            // Track installation
            if (window.posthog) {
                window.posthog.capture('pwa_installed');
            }
        };

        // Check if already installed
        if (window.matchMedia('(display-mode: standalone)').matches) {
            setIsInstalled(true);
        }

        window.addEventListener('beforeinstallprompt', handleBeforeInstall);
        window.addEventListener('appinstalled', handleAppInstalled);

        return () => {
            window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
            window.removeEventListener('appinstalled', handleAppInstalled);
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

    // Prompt installation
    const promptInstall = useCallback(async () => {
        if (!installPrompt) return false;

        try {
            installPrompt.prompt();
            const { outcome } = await installPrompt.userChoice;

            // Track choice
            if (window.posthog) {
                window.posthog.capture('pwa_install_prompt_response', { outcome });
            }

            if (outcome === 'accepted') {
                setInstallPrompt(null);
                return true;
            }
            return false;
        } catch (error) {
            console.error('Install prompt error:', error);
            return false;
        }
    }, [installPrompt]);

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
