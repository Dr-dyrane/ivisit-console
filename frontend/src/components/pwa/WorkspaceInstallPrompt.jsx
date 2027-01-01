import React from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { usePWAContext } from '../../contexts/PWAContext';
import { InstallPrompt } from './InstallPrompt';

// The protected route has already validated the actor, MFA, profile and onboarding.
export function WorkspaceInstallPrompt() {
    const { isIsolatedDemo } = useAuth();
    const pwa = usePWAContext();
    const {search} = useLocation();
    if (isIsolatedDemo || pwa.isInstalled || new URLSearchParams(search).has('setup')) return null;
    return <InstallPrompt mode={pwa.installMode} pending={pwa.isPromptingInstall} onInstall={pwa.promptInstall} />;
}
