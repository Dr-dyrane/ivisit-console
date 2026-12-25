'use client';

import React, { createContext, useContext, useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {getViewportState} from '../config/breakpoints';

const LayoutContext = createContext({
    isScrolledDown: false,
    sidebarMode: 'smart',
    sidebarWidth: 72,
    toggleSidebar: () => { },
    setSidebarMode: () => { },
    isContextPanelOpen: false,
    contextMode: 'overlay',
    isFocusMode: false,
    openContextPanel: () => { },
    closeContextPanel: () => { },
    headerConfig: { title: '', actions: null, viewToggle: null, filterSheet: null },
    footerConfig: { visible: false, content: null, type: 'status' },
    pageShellConfig: { bleed: false, hideFab: false },
    setHeaderConfig: () => { },
    setFooterConfig: () => { },
    setPageShellConfig: () => { },
});

export const useLayout = () => useContext(LayoutContext);

export const resolveSidebarPreference = (saved) =>
    ['smart', 'collapsed', 'expanded'].includes(saved) ? saved : 'smart';

export const resolveCompactChromeHidden=(current,previous,hidden)=>current<=40?false:current-previous>4?true:previous-current>4?false:hidden;


export const LayoutProvider = ({ children }) => {
    const [isScrolledDown, setIsScrolledDown] = useState(false);
    const lastChromeScroll=useRef(0);

    // Breakpoints
    const XL_BREAKPOINT = 1280;

    // Helper to get initial mode
    const getInitialMode = () => {
        if (typeof window !== 'undefined') {
            try { return resolveSidebarPreference(localStorage.getItem('sidebarMode')); }
            catch { return resolveSidebarPreference(null); }
        }
        return resolveSidebarPreference(null);
    };

    const [sidebarMode, setSidebarModeState] = useState(getInitialMode);

    // Track user preference separately from current display mode
    const userPreferredModeRef = useRef(getInitialMode());
    const isResizingRef = useRef(false);

    // Wrapper for manual mode changes
    const setSidebarMode = useCallback((mode) => {
        if (!isResizingRef.current) {
            userPreferredModeRef.current = mode;
            try { localStorage.setItem('sidebarMode', mode); } catch { /* Keep current session preference. */ }
        }
        setSidebarModeState(mode);
    }, []);

    // Persist to localStorage whenever it changes (only if it matches preference, to avoid saving auto-collapsed state)
    // Actually, we handle persistence in the setter now to avoid saving responsive overrides.
    // So we remove the useEffect that writes to localStorage on sidebarMode change.


    const [isContextPanelOpen, setIsContextPanelOpen] = useState(false);
    const contextMode = 'overlay';
    const [headerConfig, setHeaderConfig] = useState({ title: '', actions: null, viewToggle: null, filterSheet: null });
    const [footerConfig, setFooterConfig] = useState({ visible: false, content: null, type: 'status', instanceId: null });
    const [pageShellConfig, setPageShellConfig] = useState({ bleed: false, hideFab: false });

    const COLLAPSED_WIDTH = 72;
    const EXPANDED_WIDTH = 260;

    const sidebarWidth = useMemo(() =>
        sidebarMode === 'expanded' ? EXPANDED_WIDTH : COLLAPSED_WIDTH
        , [sidebarMode]);

    const toggleSidebar = useCallback(() => {
        const nextMode = sidebarMode === 'expanded' ? 'smart' : 'expanded';
        setSidebarMode(nextMode);
    }, [sidebarMode, setSidebarMode]);

    const openContextPanel = useCallback(() => {
        setIsContextPanelOpen(true);
    }, []);

    const closeContextPanel = useCallback(() => {
        setIsContextPanelOpen(false);
    }, []);

    const isFocusMode = useMemo(() => isContextPanelOpen, [isContextPanelOpen]);

    const location = useLocation();

    // Auto-close context panel on route change or Modal open
    useEffect(() => {
        setIsContextPanelOpen(false);
        setIsScrolledDown(false);
        lastChromeScroll.current=document.getElementById('main-content')?.scrollTop||0;
    }, [location.pathname]);

    useEffect(() => {
        const handleModalOpen = () => setIsContextPanelOpen(false);
        window.addEventListener('modal-opened', handleModalOpen);
        window.addEventListener('openUserModal', handleModalOpen); // Also catch the specific user modal trigger

        return () => {
            window.removeEventListener('modal-opened', handleModalOpen);
            window.removeEventListener('openUserModal', handleModalOpen);
        };
    }, []);


    // Scroll Observer
    useEffect(() => {
        const mainContent = document.getElementById('main-content');
        const handleScroll = () => {
            const next=mainContent?mainContent.scrollTop:window.scrollY;
            const previous=lastChromeScroll.current;
            if(Math.abs(next-previous)>4||next<=40)lastChromeScroll.current=next;
            if(getViewportState(window.innerWidth).usesCompactNavigation)setIsScrolledDown(hidden=>resolveCompactChromeHidden(next,previous,hidden));
            else setIsScrolledDown(next>40);
        };

        const target = mainContent || window;
        target.addEventListener('scroll', handleScroll, { passive: true });
        return () => target.removeEventListener('scroll', handleScroll);
    }, []);

    // Responsive Sidebar Logic
    useEffect(() => {
        if (typeof window === 'undefined') return;

        const handleResize = () => {
            isResizingRef.current = true;
            const width = window.innerWidth;
            const preference = userPreferredModeRef.current;

            let newMode = preference;

            // Apply constraints based on breakpoints
            if (width < XL_BREAKPOINT) {
                // Compact phone/tablet composition owns navigation below 1280px.
                newMode = 'collapsed';
            }
            // >= 1280px: Allow preference (Expanded or Smart)

            setSidebarModeState(prev => {
                if (prev !== newMode) return newMode;
                return prev;
            });
            isResizingRef.current = false;
        };

        // Run initially
        handleResize();

        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []); // Removed specific deps to avoid loop, handleResize reads refs

    // Safe setters that don't use JSON.stringify on React Elements

    // Safe setters that don't use JSON.stringify on React Elements
    const setHeaderConfigStable = useCallback((config) => {
        setHeaderConfig(prev => {
            const newConfig = typeof config === 'function' ? config(prev) : config;
            if (prev.title === newConfig.title) return prev;
            return newConfig;
        });
    }, []);

    const setFooterConfigStable = useCallback((config) => {
        setFooterConfig(prev => {
            const newConfig = typeof config === 'function' ? config(prev) : config;
            if (prev.instanceId === newConfig.instanceId && prev.visible === newConfig.visible) return prev;
            return newConfig;
        });
    }, []); // Remove setFooterConfig dependency

    const setPageShellConfigStable = useCallback((config) => {
        setPageShellConfig(prev => {
            const newConfig = typeof config === 'function' ? config(prev) : config;
            const nextConfig = {
                bleed: Boolean(newConfig.bleed),
                hideFab: Boolean(newConfig.hideFab),
            };
            if (prev.bleed === nextConfig.bleed && prev.hideFab === nextConfig.hideFab) return prev;
            return nextConfig;
        });
    }, []);

    const value = useMemo(() => ({
        isScrolledDown,
        sidebarMode,
        setSidebarMode,
        sidebarWidth,
        toggleSidebar,
        isContextPanelOpen,
        contextMode,
        isFocusMode,
        openContextPanel,
        closeContextPanel,
        headerConfig,
        setHeaderConfig: setHeaderConfigStable,
        footerConfig,
        setFooterConfig: setFooterConfigStable,
        pageShellConfig,
        setPageShellConfig: setPageShellConfigStable
    }), [isScrolledDown, sidebarMode, setSidebarMode, sidebarWidth, toggleSidebar, isContextPanelOpen, contextMode, isFocusMode, openContextPanel, closeContextPanel, headerConfig, setHeaderConfigStable, footerConfig, setFooterConfigStable, pageShellConfig, setPageShellConfigStable]);

    return (
        <LayoutContext.Provider value={value}>
            {children}
        </LayoutContext.Provider>
    );
};

// Hook for pages to register their header content
export const usePageHeader = (title, actions, viewToggle = null, filterSheet = null, titleMode = "page") => {
    const { setHeaderConfig } = useLayout();

    useEffect(() => {
        setHeaderConfig({ title, actions, viewToggle, filterSheet, titleMode });
        return () => {
            setHeaderConfig(prev => {
                if (prev.title === title) return { title: '', actions: null, viewToggle: null, filterSheet: null };
                return prev;
            });
        };
    }, [title, actions, viewToggle, filterSheet, titleMode, setHeaderConfig]);
};

// Hook for pages to register their footer content
export const usePageFooter = (content, type = 'status', visible = true) => {
    const { setFooterConfig } = useLayout();
    const instanceId = React.useMemo(() => Math.random().toString(36).substr(2, 9), []);

    useEffect(() => {
        if (!visible) {
            setFooterConfig(prev => {
                if (prev.instanceId === instanceId) return { visible: false, content: null, type: 'status' };
                return prev;
            });
            return;
        }

        setFooterConfig({ content, type, visible: true, instanceId });

        return () => {
            setFooterConfig(prev => {
                if (prev.instanceId === instanceId) return { visible: false, content: null, type: 'status' };
                return prev;
            });
        };
    }, [content, type, visible, instanceId, setFooterConfig]);
};

// Hook for pages that need the route surface to own spacing instead of the app shell.
export const usePageShell = ({ bleed = false, hideFab = false } = {}) => {
    const { setPageShellConfig } = useLayout();

    useEffect(() => {
        setPageShellConfig({ bleed, hideFab });
        return () => {
            setPageShellConfig({ bleed: false, hideFab: false });
        };
    }, [bleed, hideFab, setPageShellConfig]);
};
