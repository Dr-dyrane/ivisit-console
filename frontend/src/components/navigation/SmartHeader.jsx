import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useLocation, useNavigate, useNavigationType } from 'react-router-dom';
import { useNavigation } from '../../contexts/NavigationContext';
import { useLayout } from '../../contexts/LayoutContext';
import { useAuth } from '../../contexts/AuthContext';
import { PanelRightOpen, ChevronLeft } from 'lucide-react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '../ui/sheet';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { MobileNavMenu } from './MobileNavMenu';
import { TapButton } from '../mobile/canon/Tap';
import { AccountOrb } from './AccountOrb';
import { CopilotActionButton } from '../../features/copilot';
import { MOBILE_SHEET_MATERIAL, MOBILE_SHEET_SCRIM, SHARED_MENU_SHEET_WIDTH } from '../mobile/canon/constants';
import { getAccessibleNav, hospitalFleetParentPath } from '../../config/navigation';
import { getPhoneNavigationItems } from '../../config/mobileNavigation';
import { PhoneDock } from './PhoneDock';

const HeaderDivider = () => (
    <div className="mx-2 h-6 w-[2px] rounded-pill bg-foreground/[0.06]" aria-hidden="true" />
);

export const SmartHeader = () => {
    const location = useLocation();
    const navigate = useNavigate();
    const navigationType = useNavigationType();
    const { isPhone, isTablet, usesCompactNavigation } = useNavigation();
    const { adaptiveNavigation } = useNavigation();
    const { isScrolledDown, headerConfig, sidebarWidth, isContextPanelOpen, openContextPanel, closeContextPanel } = useLayout();
    const { user, profile, can } = useAuth();
    const reduceMotion=useReducedMotion();
    const fleetParentPath=hospitalFleetParentPath(location,profile?.role);
    const activeDockPath=fleetParentPath?'/hospitals':location.pathname;
    const desktopDockItems=useMemo(()=>{
        const accessible=getAccessibleNav(profile,can);
        const allowed=new Set([...accessible.main,...['ops','mgmt','finance','user'].flatMap(key=>accessible[key]?.items||[])].map(item=>item.path));
        return getPhoneNavigationItems(profile?.role,profile?.provider_type,activeDockPath,adaptiveNavigation).filter(item=>allowed.has(item.path));
    },[profile,can,activeDockPath,adaptiveNavigation]);
    const [menuOpen, setMenuOpen] = useState(false);
    const [headerFocused,setHeaderFocused]=useState(false);
    const [previousPath, setPreviousPath] = useState(null);
    const historyRef = useRef({ entries: [], index: -1 });

    // Context actions and legacy shell triggers can open or close the mobile account sheet.
    useEffect(() => {
        const handleClose = () => setMenuOpen(false);
        const handleOpen = () => setMenuOpen(true);
        window.addEventListener('closeMobileMenu', handleClose);
        window.addEventListener('openMobileMenu', handleOpen);
        return () => {
            window.removeEventListener('closeMobileMenu', handleClose);
            window.removeEventListener('openMobileMenu', handleOpen);
        };
    }, []);

    // Global type-to-search shortcut: Cmd/Ctrl+K anywhere, '/' outside text fields.
    useEffect(() => {
        const handleShortcut = (event) => {
            const key = typeof event.key === 'string' ? event.key.toLowerCase() : '';
            const isCommandK = (event.metaKey || event.ctrlKey) && key === 'k';
            const isSlash = key === '/' && !event.metaKey && !event.ctrlKey && !event.altKey;
            if (!isCommandK && !isSlash) return;
            if (isSlash) {
                // Never steal '/' while the user is typing or another dialog is open.
                if (event.target?.closest?.('input,textarea,[contenteditable="true"]')) return;
                if (document.querySelector('[role="dialog"][data-state="open"]')) return;
            }
            event.preventDefault();
            navigate('/search');
        };
        window.addEventListener('keydown', handleShortcut);
        return () => window.removeEventListener('keydown', handleShortcut);
    }, [navigate]);

    useEffect(() => {
        const history = historyRef.current;
        const entry = { key: location.key, path: location.pathname };
        if (history.entries[history.index]?.key === entry.key) return;
        if (navigationType === 'POP') {
            const index = history.entries.findIndex(item => item.key === entry.key);
            if (index >= 0) history.index = index;
            else { history.entries = [entry]; history.index = 0; }
        } else if (navigationType === 'REPLACE' && history.index >= 0) {
            history.entries[history.index] = entry;
        } else {
            history.entries = [...history.entries.slice(0, history.index + 1), entry].slice(-24);
            history.index = history.entries.length - 1;
        }
        setPreviousPath(history.entries[history.index - 1]?.path || null);
    }, [location.key, location.pathname, navigationType]);

    const isHome = location.pathname === '/';
    const sharedTabletPage = isTablet && (isHome || ['/hospitals','/emergencies','/search','/notifications'].includes(location.pathname));
    const [todayCopilotRequest,setTodayCopilotRequest]=useState(null);
    useEffect(()=>{
        if(!isHome){setTodayCopilotRequest(null);return;}
        const receive=event=>setTodayCopilotRequest(event.detail?.copilotRequest||null);
        window.addEventListener('todayRouteContextUpdated',receive);
        window.dispatchEvent(new CustomEvent('requestTodayRouteContext'));
        return ()=>window.removeEventListener('todayRouteContextUpdated',receive);
    },[isHome]);

    // Context-aware account trigger: on home ('/') there is no history to render,
    // so the avatar owns the LEFT section (the app-home menu idiom); on every other
    // page it yields the left to the back+history chip and sits RIGHT.
    const accountButton = (
        <TapButton
            onClick={() => setMenuOpen(true)}
            className="relative flex h-[44px] w-[44px] items-center justify-center rounded-pill shrink-0"
            aria-label="Open account menu"
            aria-expanded={menuOpen}
            aria-haspopup="dialog"
        >
            <AccountOrb profile={profile} user={user} />
        </TapButton>
    );

    const getRouteLabel = (pathname) => {
        if (!pathname) return 'Home';
        if (pathname === '/') return 'Home';
        if (pathname==='/search') return 'Search';
        if (pathname==='/notifications') return 'Notifications';
        if (pathname.startsWith('/map')) return 'Map';
        if (pathname.startsWith('/analytics')) return 'Analytics';
        if (pathname.startsWith('/hospitals')) return 'Hospitals';
        if (pathname.startsWith('/ambulances')) return 'Ambulances';
        if (pathname.startsWith('/doctors')) return 'Staff';
        if (pathname.startsWith('/visits')) return 'Visits';
        if (pathname.startsWith('/emergencies')) return 'Requests';
        if (pathname.startsWith('/verification')) return 'Approvals';
        if (pathname.startsWith('/users')) return 'Users';
        if (pathname.startsWith('/organizations')) return 'Organizations';
        if (pathname.startsWith('/settings')) return 'Settings';
        if (pathname.startsWith('/health-news')) return 'Health News';
        if (pathname.startsWith('/support-tickets')) return 'Support';
        if (pathname.startsWith('/insurance')) return 'Insurance';
        if (pathname.startsWith('/subscriptions')) return 'Email Subscribers';
        if (pathname.startsWith('/wallet')) return 'Payments';
        if (pathname.startsWith('/pricing')) return 'Pricing';
        return 'Back';
    };

    // One back control, one destination, at the leading edge on every viewport.
    const backButton = !isHome && (
        <TapButton
            onClick={() => fleetParentPath ? navigate(fleetParentPath) : previousPath ? navigate(-1) : navigate('/')}
            className="min-h-[44px] min-w-[44px] max-w-[140px] inline-flex items-center gap-[2px] shrink text-[13px] font-medium text-[hsl(var(--spark)/0.9)] truncate"
            aria-label="Go back"
            title={fleetParentPath ? 'Hospitals' : getRouteLabel(previousPath)}
            data-header-back="true"
            data-desktop-back={!usesCompactNavigation ? true : undefined}
        >
            <ChevronLeft className="h-[18px] w-[18px] shrink-0" />
            <span className="truncate">{fleetParentPath ? 'Hospitals' : getRouteLabel(previousPath)}</span>
        </TapButton>
    );

    return (
        <>
            <motion.header
                data-modal-chrome="true"
                data-compact-header={usesCompactNavigation?'true':undefined}
                onFocusCapture={()=>setHeaderFocused(true)}
                onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setHeaderFocused(false);}}
                initial={{ y: -100 }}
                animate={{
                    y: usesCompactNavigation?(isScrolledDown&&!headerFocused?'-100%':'0%'):(isScrolledDown&&!headerFocused?-100:0),
                    opacity: isScrolledDown&&!headerFocused ? 0 : 1,
                    // Desktop offsets for the sidebar. Compact chrome has a dedicated
                    // inset content row inside the edge-to-edge glass.
                    ...(!usesCompactNavigation?{paddingLeft:sidebarWidth}:{}),
                }}
                transition={{
                    type: "spring",
                    stiffness: 300,
                    damping: 30,
                    mass: 0.8
                }}
                // Shared header chrome for route title, shell actions, and mobile account access.
                className={`fixed z-40 flex items-center justify-between transition-all duration-300 ${usesCompactNavigation
                    ? 'pointer-events-auto'
                    : 'top-0 left-0 right-0 h-16 pointer-events-auto'
                    }`}
                style={{
                    ...(!usesCompactNavigation?{paddingRight:'32px',paddingTop:'0'}:{}),
                    pointerEvents:isScrolledDown&&!headerFocused?'none':undefined,
                }}
            >
                {/* MOBILE: 3-column flex - left / center / right */}
                {usesCompactNavigation ? (
                    <div data-compact-header-content className="relative flex h-full w-full min-w-0 items-center justify-between">
                        {/* LEFT - back button on subpages (flat: no wrapper container);
                            on home the account trigger owns this slot (no history to render). */}
                        {isHome ? accountButton : backButton}

                        {/* CENTER - home identity on phones/tablets; route title on compact tablets. */}
                        {isHome ? (
                            <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-[6px] px-[10px] py-[4px] pointer-events-none select-none">
                                <img src="/logo.png" alt="iVisit" className="h-[16px] w-[16px] object-contain opacity-90" />
                                <span className="text-[13px] font-semibold tracking-tight text-foreground/88 inline-flex items-center">
                                    iVisit
                                    <span className="text-primary leading-none">.</span>
                                </span>
                            </div>
                        ) : isTablet && !sharedTabletPage && headerConfig.title ? (
                            <motion.h1
                                key={headerConfig.title}
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                data-header-title-mode={headerConfig.titleMode || "page"}
                                className={`pointer-events-none absolute left-1/2 max-w-[14rem] -translate-x-1/2 truncate ${headerConfig.titleMode === "breadcrumb" ? "text-xs font-normal text-muted-foreground" : "text-sm font-semibold text-foreground"}`}
                            >
                                {headerConfig.title}
                            </motion.h1>
                        ) : (
                            null
                        )}

                        {/* RIGHT - search, notifications; account joins only on subpages
                            (on home it sits left). */}
                        <div className="flex items-center gap-[4px] shrink-0">
                            {(isPhone||isTablet) && isHome && <CopilotActionButton iconOnly label="Explain today" request={todayCopilotRequest}/>}
                            {!isHome && accountButton}
                        </div>
                    </div>
                ) : (
                    /* DESKTOP layout */
                    <>
                        {!isHome && (
                            <div data-desktop-back-slot className="absolute left-4 top-2.5 flex max-w-[112px] items-center">
                                {backButton}
                            </div>
                        )}
                        <div className="flex min-w-0 items-center overflow-hidden h-full pl-6">
                            {!isHome && <div aria-hidden="true" className="w-11 shrink-0" />}
                            <AnimatePresence mode="wait">
                                {headerConfig.title && !sharedTabletPage && (
                                    <motion.h1
                                        key={headerConfig.title}
                                        initial={{ opacity: 0, x: -10 }}
                                        animate={{ opacity: 1, x: 0 }}
                                        exit={{ opacity: 0, x: 10 }}
                                        data-header-title-mode={headerConfig.titleMode || "page"}
                                        className={`truncate max-w-[150px] md:max-w-[350px] ${headerConfig.titleMode === "breadcrumb" ? "text-xs font-normal text-muted-foreground" : "text-sm md:text-xl font-semibold tracking-tight text-foreground"}`}
                                    >
                                        {headerConfig.title}
                                    </motion.h1>
                                )}
                            </AnimatePresence>
                        </div>
                        <div className="flex items-center gap-3 ml-auto">
                            {headerConfig.viewToggle && (
                                <div className="flex items-center gap-2">
                                    {headerConfig.viewToggle}
                                </div>
                            )}
                            {headerConfig.filterSheet && !sharedTabletPage && location.pathname !== "/hospitals" && (
                                <div className="flex items-center gap-2">
                                    {headerConfig.filterSheet}
                                </div>
                            )}
                            {(headerConfig.viewToggle || (headerConfig.filterSheet && !sharedTabletPage && location.pathname !== "/hospitals")) && (
                                <HeaderDivider />
                            )}
                            {headerConfig.actions && !(isTablet && isHome) && (
                                <div className="flex items-center gap-2">
                                    {headerConfig.actions}
                                </div>
                            )}
                            {isHome && <CopilotActionButton iconOnly label="Explain today" request={todayCopilotRequest}/>}
                            <TooltipProvider delayDuration={300}>
                                <Tooltip>
                                    <TooltipTrigger asChild>
                                        <button
                                            onClick={isContextPanelOpen ? closeContextPanel : openContextPanel}
                                            className={`flex items-center justify-center h-9 w-9 rounded-icon transition-all duration-300 ${isContextPanelOpen
                                                ? 'bg-foreground/[0.10] dark:bg-white/[0.12] text-foreground'
                                                : 'surface-control text-muted-foreground hover:text-foreground'
                                                }`}
                                            aria-label={isContextPanelOpen ? "Close quick actions panel" : "Open quick actions panel"}
                                            aria-expanded={isContextPanelOpen}
                                            aria-controls="quick-actions-panel"
                                            data-state={isContextPanelOpen ? 'open' : 'closed'}
                                        >
                                            <PanelRightOpen className="h-4 w-4" />
                                        </button>
                                    </TooltipTrigger>
                                    <TooltipContent side="bottom">
                                        <p>{isContextPanelOpen ? "Close quick actions panel" : "Quick Actions"}</p>
                                    </TooltipContent>
                                </Tooltip>
                            </TooltipProvider>
                        </div>
                    </>
                )}
            </motion.header>

            {!usesCompactNavigation && <PhoneDock items={desktopDockItems} activePath={activeDockPath} reduceMotion={reduceMotion} vertical onOpenMenu={()=>setMenuOpen(true)} menuOpen={menuOpen} profile={profile} user={user}/>}
            {/* Shared account Menu (Left to Right). */}
            <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
                <SheetContent
                    side="left"
                    hideCloseButton
                    data-mobile-sheet="true"
                    overlayClassName={MOBILE_SHEET_SCRIM}
                    className={`${SHARED_MENU_SHEET_WIDTH} p-0 ${MOBILE_SHEET_MATERIAL} rounded-r-sheet overflow-hidden`}
                >
                    <SheetTitle className="sr-only">Navigation</SheetTitle>
                    <SheetDescription className="sr-only">
                        Open pages, quick actions, account, and theme controls.
                    </SheetDescription>
                    <MobileNavMenu onClose={() => setMenuOpen(false)} showClose closeLabel="Close menu" />
                </SheetContent>
            </Sheet>

        </>
    );
};
