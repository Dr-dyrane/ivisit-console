'use client';

import React, { createContext, useContext } from 'react';
import { usePWA } from '../hooks/usePWA';
import { OfflineIndicator, UpdateNotification } from '../components/pwa';

// Create PWA Context
const PWAContext = createContext(null);

// Custom hook to access PWA context
export const usePWAContext = () => {
    const context = useContext(PWAContext);
    if (!context) {
        throw new Error('usePWAContext must be used within PWAProvider');
    }
    return context;
};

/**
 * PWAProvider - Provides PWA functionality throughout the app
 * Owns the install capability and global offline/update notices.
 */
export const PWAProvider = ({ children }) => {
    const pwa = usePWA();

    return (
        <PWAContext.Provider value={pwa}>
            {/* Offline Indicator - Always at top */}
            <OfflineIndicator isOnline={pwa.isOnline} />

            {/* App Content */}
            {children}

            {/* Update Notification - Top right */}
            <UpdateNotification
                isVisible={pwa.updateAvailable}
                onUpdate={pwa.applyUpdate}
                onDismiss={pwa.dismissUpdate}
            />
        </PWAContext.Provider>
    );
};

export default PWAProvider;
