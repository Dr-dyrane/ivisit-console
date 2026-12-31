'use client';

import React, { useState, useEffect, useMemo, useRef, useLayoutEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { LogOut, Sun, Moon, MoreHorizontal, X, PlayCircle } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import {IviMark} from '../../features/copilot/components/IviMark';
import { useTheme } from '../../contexts/ThemeContext';
import { useLayout } from '../../contexts/LayoutContext';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { TapButton, TapCard } from '../mobile/canon/Tap';
import { mobileMotion } from '../mobile/mobileMotion';
import { useScrollEdgeFade } from '../../hooks/useScrollEdgeFade';
import { AccountOrb } from './AccountOrb';
import { DockGlyph, hasDockGlyph } from './DockGlyph';
import { GROUP_PANEL_FLAT, ROW_IDENTITY_TONES, RowTrailingValue } from '../mobile/canon/GroupedList';
import { readNavigationCount } from '../../config/rowSemantics';
import { navigationIdentity } from '../../config/navigationIdentity';
import { getAccessibleNav, getMobileMenuNavigation } from '../../config/navigation';
import { ContextPanel } from './ContextPanel';
import { useNavigation } from '../../contexts/NavigationContext';
import { useConsoleCopilot } from '../../features/copilot/ConsoleCopilotContext';
import { usePageActions } from '../../contexts/PageActionsContext';
import { getRouteOwnedMobileAction } from '../../config/mobileRouteActions';
import { routeOwnsShellAction } from '../../config/routeActionOwnership';

export const MobileNavMenu = ({ onClose, initialTab = 'menu', useRouteIvi = false, showClose = false, closeLabel = 'Close quick actions panel', onSwitchToDemo, demoSwitchActive = false, demoSwitchPending = false }) => {
    const navigate = useNavigate();
    const copilot=useConsoleCopilot();
    const reduceMotion = useReducedMotion();
    const location = useLocation();
    const { signOut, can, profile, user, demoRoster } = useAuth();
    const { theme, toggleTheme } = useTheme();
    const { headerConfig } = useLayout();
    const {isPhone,isTablet,adaptiveNavigation,adaptiveScope,navigationCounts={}}=useNavigation();
    const {pageAction}=usePageActions();
    const contextOwnsActions=(demoRoster && location.pathname.startsWith('/users')) || ['/pricing','/wallet','/insurance','/subscriptions','/support-tickets','/health-news','/analytics','/map','/god-mode'].some(path=>location.pathname===path || location.pathname.startsWith(path+'/'));
    const contextAction=(isPhone||isTablet)&&!contextOwnsActions&&location.pathname!=='/hospitals'&&!location.pathname.startsWith('/emergencies')&&!location.pathname.startsWith('/ambulances')&&!location.pathname.startsWith('/doctors')&&!location.pathname.startsWith('/visits')?getRouteOwnedMobileAction(location.pathname,profile,pageAction,can):null;
    const [activeTab, setActiveTab] = useState(initialTab); // 'menu' | 'context'
    const accountName = profile?.full_name || profile?.username || 'User';
    const routeOwnsMobileAction = routeOwnsShellAction(location.pathname);
    const showPageActions = Boolean(headerConfig.actions) && location.pathname !== '/' && !routeOwnsMobileAction;

    // Get accessible navigation items based on current user permissions
    const accessibleNav = useMemo(() => {
        return getAccessibleNav(profile, can);
    }, [profile, can]);

    const menuPreference = useRef({ scope: adaptiveScope, preference: adaptiveNavigation });
    if (menuPreference.current.scope !== adaptiveScope) menuPreference.current = { scope: adaptiveScope, preference: adaptiveNavigation };
    const menuNavigation = getMobileMenuNavigation(accessibleNav, menuPreference.current.preference);
    const activeInMore = menuNavigation.more.some(item => item.path === location.pathname);
    const [moreOpen, setMoreOpen] = useState(activeInMore);
    useEffect(() => setMoreOpen(activeInMore), [location.pathname, activeInMore]);
    const menuScrollRef = useRef(null);
    const menuHeaderRef = useRef(null);
    const menuFooterRef = useRef(null);
    // The pinned controls are layers over the full scrollport, not siblings
    // that shrink it. Measure their actual clearance for text scaling/resize.
    useLayoutEffect(() => {
        const port = menuScrollRef.current;
        const header = menuHeaderRef.current;
        const footer = menuFooterRef.current;
        if (!port || !header || !footer) return;
        const sync = () => {
            port.style.setProperty('--menu-header-clearance', `${header.offsetHeight}px`);
            port.style.setProperty('--menu-footer-clearance', `${footer.offsetHeight}px`);
        };
        sync();
        const resize = typeof ResizeObserver === 'function' ? new ResizeObserver(sync) : null;
        resize?.observe(header);
        resize?.observe(footer);
        window.addEventListener('resize', sync);
        return () => {
            resize?.disconnect();
            window.removeEventListener('resize', sync);
        };
    }, []);
    useScrollEdgeFade(menuScrollRef);
    const moreSectionRef = useRef(null);
    const revealMoreRef = useRef(false);

    const revealMore = () => {
        const container = menuScrollRef.current;
        const section = moreSectionRef.current;
        if (!revealMoreRef.current || !container || !section) return;
        revealMoreRef.current = false;
        const top = container.scrollTop + section.getBoundingClientRect().top - container.getBoundingClientRect().top - (menuHeaderRef.current?.offsetHeight || 0);
        container.scrollTo({ top, behavior: reduceMotion ? 'instant' : 'smooth' });
    };
    useLayoutEffect(() => {
        if (moreOpen && reduceMotion) revealMore();
    }, [moreOpen, reduceMotion]);
    const toggleMore = () => {
        revealMoreRef.current = !moreOpen;
        setMoreOpen(!moreOpen);
    };


    // Auto-close sheet when context panel actions trigger a modal.
    // Canon #18: Preserve spatial memory: sheet dismisses, modal appears.
    useEffect(() => {
        const modalEvents = [
            'openAnalyticsModal', 'openVisitModal', 'openEmergencyModal',
            'openDoctorModal', 'openHospitalModal',
            'openSupportTicketModal', 'openInsuranceModal', 'openFilters',
            'openProfileModal', 'openSecurityModal', 'openSupportModal',
            'openSubscriptionModal', 'openEmailActionsModal', 'openPricingModal',
            'openOrganizationModal',
            'openUserAnalytics', 'openVisitAnalytics',
            'openUserModal', 'openInviteUserModal', 'exportAnalytics', 'exportLedger',
            'openWalletAnalytics', 'openInsuranceAnalytics',
        ];

        const handleModalOpen = () => onClose();

        modalEvents.forEach(evt => window.addEventListener(evt, handleModalOpen));
        return () => modalEvents.forEach(evt => window.removeEventListener(evt, handleModalOpen));
    }, [onClose]);

    const handleNavigate = (path) => {
        navigate(path);
        onClose();
    };

    const rowClass = 'w-full min-h-[52px] flex items-center gap-3 px-2 py-2.5 text-left rounded-inner transition-colors enabled:hover:bg-foreground/[0.05]';
    const renderLink = (item) => {
        const active = location.pathname === item.path;
        const tone = ROW_IDENTITY_TONES[navigationIdentity(item.path).tone];
        const count = readNavigationCount(navigationCounts[item.path]);
        return <React.Fragment key={item.path}>
            <TapCard onClick={() => handleNavigate(item.path)}
                className={`${rowClass} ${active ? 'bg-foreground/[0.06] dark:bg-white/[0.08]' : ''}`}
                aria-label={item.label} aria-description={count===null?undefined:`${count} records`} aria-current={active ? 'page' : undefined} data-state={active ? 'active' : 'idle'}>
                <span className={`h-9 w-9 rounded-icon identity-orb shrink-0 flex items-center justify-center ${tone}`}>{hasDockGlyph(item.path) ? <DockGlyph id={item.path} size={18} className="shrink-0"/> : <item.icon size={18} aria-hidden="true"/>}</span>
                <span className="min-w-0 flex-1 text-sm md:text-base font-medium text-foreground">{item.label}</span>
                {count!==null&&<RowTrailingValue label={`${count} records`}>{count.toLocaleString()}</RowTrailingValue>}
            </TapCard>
        </React.Fragment>;
    };

    return (
        <div data-menu-layered className="relative isolate h-full min-h-0 text-foreground no-scrollbar">
            {/* 1. BRANDING & TOGGLE */}
            <div ref={menuHeaderRef} data-menu-pinned="top" className="absolute inset-x-0 top-0 z-20 p-2 pb-0">
                <div className="h-12 flex items-center mb-2">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-icon bg-primary/10 flex items-center justify-center flex-shrink-0">
                            <img src="/logo.png" alt="logo" className="w-5 h-5 object-contain" />
                        </div>
                        <div className="flex flex-col leading-none">
                            <span className="text-xl font-bold tracking-tighter">iVisit<span className="text-primary text-base">.</span> <span className="text-primary text-[10px] font-normal italic uppercase tracking-wider">Console</span></span>
                        </div>
                    </div>
                    {showClose&&<TapButton onClick={onClose} aria-label={closeLabel} className="ml-auto h-11 w-11 rounded-pill flex items-center justify-center text-muted-foreground hover:bg-foreground/10"><X className="h-5 w-5" aria-hidden="true"/></TapButton>}
                </div>

                {/* TAB TOGGLE (Subtle Segmented Control) */}
                <div data-menu-segments className="rounded-inner surface-card flex relative mb-3">
                    <motion.div
                        className="absolute top-0.5 bottom-0.5 bg-foreground/[0.08] dark:bg-white/[0.10] rounded-button"
                        initial={false}
                        animate={{
                            left: activeTab === 'menu' ? '2px' : '50%',
                            width: 'calc(50% - 2px)',
                        }}
                        transition={reduceMotion?{duration:0}:mobileMotion.spring}
                    />
                    <TapButton
                        onClick={() => setActiveTab('menu')}
                        className={`flex-1 relative z-10 min-h-[44px] py-1.5 text-[12px] font-medium tracking-tight text-center transition-colors duration-200 ${activeTab === 'menu' ? 'text-foreground' : 'text-muted-foreground'
                            }`}
                        aria-label="Show menu"
                        aria-pressed={activeTab === 'menu'}
                    >
                        Menu
                    </TapButton>
                    <TapButton
                        onClick={() => setActiveTab('context')}
                        className={`flex-1 relative z-10 min-h-[44px] py-1.5 text-[12px] font-medium tracking-tight text-center transition-colors duration-200 ${activeTab === 'context' ? 'text-foreground' : 'text-muted-foreground'
                            }`}
                        aria-label="Show quick actions"
                        aria-pressed={activeTab === 'context'}
                    >
                        Quick Actions
                    </TapButton>
                </div>
            </div>

            {/* 2. MAIN CONTENT AREA */}
            <div ref={menuScrollRef} data-scroll-edge-fade data-menu-scrollport className="absolute inset-0 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain px-2 no-scrollbar">
                {(useRouteIvi ? copilot.routeIviAvailable : copilot.guideAvailable)&&<TapCard onClick={()=>{onClose();if(useRouteIvi) copilot.openRouteIvi();else copilot.openGuide();}} className={rowClass+' surface-card rounded-card mb-3'}>
                    <span className="h-9 w-9 flex shrink-0 items-center justify-center"><IviMark size={28}/></span>
                    <span className="flex-1 min-w-0 text-sm md:text-base font-medium">Ask Ivi</span>
                </TapCard>}
                <AnimatePresence mode="wait">
                    {activeTab === 'menu' ? (
                        <motion.div
                            key="menu-content"
                            initial={reduceMotion?false:{opacity:0,x:-8}}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{opacity:0,x:reduceMotion?0:-8}} transition={mobileMotion.quick}
                            className="space-y-3"
                        >
                            {/* Primary routes stay directly reachable from overflow even when the
                                compact bottom island does not allocate them a resting slot. */}
                            <nav
                                className={GROUP_PANEL_FLAT}
                                data-mobile-primary-navigation
                                aria-label="Primary pages"
                            >
                                {menuNavigation.primary.map((item,index) => renderLink(item,index))}
                            </nav>

                            {menuNavigation.more.length > 0 && (
                                <div ref={moreSectionRef} className="space-y-1" style={moreOpen ? { minHeight: Math.max(0, (menuScrollRef.current?.clientHeight || 0) - (menuHeaderRef.current?.offsetHeight || 0) - (menuFooterRef.current?.offsetHeight || 0)) } : undefined}>
                                  <div className={GROUP_PANEL_FLAT}>
                                    <TapButton onClick={toggleMore}
                                        className={rowClass}
                                        aria-label="More destinations" aria-description={`${menuNavigation.more.length} destinations`} aria-expanded={moreOpen} aria-controls="mobile-menu-more">
                                        <span className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center ${ROW_IDENTITY_TONES.muted}`}><MoreHorizontal size={18} aria-hidden="true"/></span>
                                        <span className="min-w-0 flex-1 text-sm md:text-base font-medium text-foreground">More</span>
                                        <RowTrailingValue label={`${menuNavigation.more.length} destinations`}>{menuNavigation.more.length}</RowTrailingValue>
                                    </TapButton>
                                    <AnimatePresence>
                                        {moreOpen && <motion.div id="mobile-menu-more" initial={reduceMotion?false:{height:0,opacity:0}}
                                            animate={{height:'auto',opacity:1}} exit={{height:0,opacity:0}}
                                            transition={reduceMotion?{duration:0}:mobileMotion.base} onAnimationComplete={revealMore} className="overflow-hidden">
                                            {menuNavigation.more.map((item,index) => renderLink(item,index))}
                                        </motion.div>}
                                    </AnimatePresence>
                                  </div>
                                </div>
                            )}

                            {onSwitchToDemo && (
                                <div className={GROUP_PANEL_FLAT}>
                                    <TapButton onClick={onSwitchToDemo} disabled={demoSwitchPending} aria-busy={demoSwitchPending} className={rowClass}>
                                        <span className={`h-9 w-9 rounded-icon shrink-0 flex items-center justify-center ${ROW_IDENTITY_TONES.muted}`}><PlayCircle size={18} aria-hidden="true" /></span>
                                        <span className="min-w-0 flex-1 text-sm md:text-base font-medium text-foreground">{demoSwitchPending ? (demoSwitchActive ? 'Returning to live…' : 'Entering Demo…') : (demoSwitchActive ? 'Exit Demo' : 'Switch to Demo')}</span>
                                    </TapButton>
                                </div>
                            )}

                            <div className="mx-4 py-1" aria-hidden="true" />

                            {showPageActions && (
                                // Neutral ground for rehosted page actions: the old bg-primary/10
                                // crimson tint put tinted-text buttons at light-on-light contrast
                                // (and was the red-token trap). Sentence-case label per v1.2.
                                <div className="p-4 rounded-card surface-card">
                                    <p className="text-[13px] font-bold text-muted-foreground mb-3 ml-1">Page actions</p>
                                    <div className="flex flex-wrap gap-2">
                                        {headerConfig.actions}
                                    </div>
                                </div>
                            )}
                        </motion.div>
                    ) : (
                        <motion.div
                            key="context-content"
                            initial={reduceMotion?false:{opacity:0,x:8}}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{opacity:0,x:reduceMotion?0:8}} transition={mobileMotion.quick}
                            className="pt-2"
                        >
                            {contextAction && <TapButton className="w-full flex items-center gap-3 px-4 py-3 min-h-[44px] rounded-card surface-card mb-3" onClick={()=>{onClose();window.dispatchEvent(new CustomEvent('phoneRouteActionRequested'));}}><contextAction.icon className="w-5 h-5"/>{contextAction.label}</TapButton>}
                            <ContextPanel embeddedMenu />
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>

            {/* 3. UTILITY FOOTER */}
            <div ref={menuFooterRef} data-menu-pinned="bottom" className="absolute inset-x-0 bottom-0 z-20 p-3 pt-1 space-y-2">
                <div className="flex gap-2">
                    <TapButton
                        onClick={toggleTheme}
                        className="flex-1 flex items-center justify-center h-12 rounded-button surface-card text-muted-foreground transition-[background,color] duration-200 ease-out active:bg-white/10 hover:text-[hsl(var(--spark)/0.92)] hover:bg-[hsl(var(--spark)/0.08)]"
                        aria-label="Toggle theme"
                    >
                        {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
                    </TapButton>
                    <TapButton
                        onClick={() => { signOut(); navigate('/login'); }}
                        className="flex-1 flex items-center justify-center h-12 rounded-button bg-destructive/5 text-destructive transition-colors active:bg-destructive/10"
                        aria-label="Sign out"
                    >
                        <LogOut className="h-5 w-5" />
                    </TapButton>
                </div>

                <TapButton
                    onClick={() => handleNavigate('/settings')}
                    className="w-full flex items-center gap-3 p-2.5 rounded-inner surface-card"
                    aria-label="Open account settings"
                >
                    <AccountOrb profile={profile} user={user}/>
                    <div className="text-left flex-1 min-w-0">
                        <p className="text-sm font-medium text-foreground truncate">{accountName}</p>
                        <p className="text-xs font-normal text-muted-foreground">Account settings</p>
                    </div>
                </TapButton>
            </div>
        </div>
    );
};
