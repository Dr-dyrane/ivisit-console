import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { mobileMotion } from '../mobile/mobileMotion';
import { useNavigation } from '../../contexts/NavigationContext';
import { getPhoneNavigationItems,getStablePhoneItems,isStablePhoneRoot } from '../../config/mobileNavigation';
import { useLayout } from '../../contexts/LayoutContext';
import { useAuth } from '../../contexts/AuthContext';
import { usePageActions } from '../../contexts/PageActionsContext';
import { PhoneDock } from './PhoneDock';
import { useLocation, useNavigate } from 'react-router-dom';
import { EmergencyRequestModal } from '../modals/index';
import { getRouteOwnedMobileAction } from '../../config/mobileRouteActions';
import { routeOwnsShellAction } from '../../config/routeActionOwnership';
import { hospitalFleetParentPath } from '../../config/navigation';
import {checkRouteAccess} from '../../config/routes';
import {useConsoleCopilot} from '../../features/copilot';

// Route and role decisions live in mobileRouteActions so this component only owns
// dock rendering, navigation, and the small set of locally hosted command modals.
export const DynamicBottomBar = () => {
    const { usesCompactNavigation, isTablet } = useNavigation();

    if (!usesCompactNavigation && !isTablet) return null;

    return <DynamicBottomBarContent compact={usesCompactNavigation} />;
};

const DynamicBottomBarContent = ({compact}) => {
    const { isPhone, adaptiveNavigation } = useNavigation();
    const { isScrolledDown } = useLayout();
    const { profile, can } = useAuth();
    const { pageAction } = usePageActions();
    const location = useLocation();
    const copilot=useConsoleCopilot();
    const [todayRequest,setTodayRequest]=useState(null);
    useEffect(()=>{
      if(location.pathname!=='/'){setTodayRequest(null);return;}
      const receive=event=>setTodayRequest(event.detail?.copilotRequest||null);
      window.addEventListener('todayRouteContextUpdated',receive);
      window.dispatchEvent(new CustomEvent('requestTodayRouteContext'));
      return ()=>window.removeEventListener('todayRouteContextUpdated',receive);
    },[location.pathname]);
    const allowed=path=>checkRouteAccess(path,profile,can);
    const showDock=!isPhone||isStablePhoneRoot(location.pathname,profile?.role,profile?.provider_type,allowed);
    const openIvi=()=>{
      if(location.pathname==='/'&&todayRequest)copilot.openCopilot(todayRequest);
      else copilot.openGuide();
    };
    const userRole = profile?.role || 'viewer';
    const fleetParentPath=hospitalFleetParentPath(location,userRole);
    const routeOwnsAction = routeOwnsShellAction(location.pathname);
    // Route-owned actions may open a locally hosted modal (routeModal) instead of
    // dispatching a window event — pages like '/' have no modal listener mounted.
    // A `to` action navigates (SPA route change, not an anchor/full reload).
    const [routeModal, setRouteModal] = useState(null);
    const [dockFocused,setDockFocused]=useState(false);
    const dockHidden=isScrolledDown&&!dockFocused;
    const reduceMotion=useReducedMotion();
    const navigate = useNavigate();
    const routeOwnedActionConfig = getRouteOwnedMobileAction(location.pathname, profile, pageAction, can);
    const routeOwnedAction = fleetParentPath ? null : routeOwnedActionConfig?.modal
        ? { ...routeOwnedActionConfig, action: () => setRouteModal(routeOwnedActionConfig.modal) }
        : routeOwnedActionConfig?.to
            ? { ...routeOwnedActionConfig, action: () => navigate(routeOwnedActionConfig.to) }
            : routeOwnedActionConfig;
    useEffect(()=>{if(!routeOwnedAction||!routeOwnsAction&&!routeOwnedAction.action)return;const run=()=>routeOwnedAction.action?.();window.addEventListener('phoneRouteActionRequested',run);return()=>window.removeEventListener('phoneRouteActionRequested',run);},[routeOwnsAction,routeOwnedAction]);

    // provider_type routes responder providers (driver/paramedic/ambulance) to the
    // driver slate; the current path lets the LAST slot morph into the current page
    // when off-slate (wayfinding rule, 2026-07-09).



    return (
        <>
            {compact && showDock && <div
                id="dynamic-bottom-bar"
                onFocusCapture={()=>setDockFocused(true)}
                onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setDockFocused(false);}}
                className="fixed left-0 right-0 flex justify-center z-50 pointer-events-none"
                style={{ bottom: 'var(--dock-bottom-offset)' }}
            >
                {!dockHidden && <div data-compact-dock-wash aria-hidden="true"/>}
                <motion.div data-compact-dock-content data-dock-hidden={dockHidden}
                    initial={false}
                    animate={{ y: reduceMotion ? 0 : dockHidden ? 20 : 0, opacity: dockHidden ? 0 : 1 }}
                    transition={reduceMotion?{duration:0}:mobileMotion.base}
                    className="w-full max-w-3xl flex items-center justify-center gap-2 pointer-events-none">
                    {/* One icon-only, role-aware navigation island on phone and tablet. */}
                    <PhoneDock items={isPhone?getStablePhoneItems(userRole,profile?.provider_type,allowed):getPhoneNavigationItems(userRole,profile?.provider_type,fleetParentPath?'/hospitals':location.pathname,adaptiveNavigation)} activePath={fleetParentPath?'/hospitals':location.pathname} reduceMotion={reduceMotion} tablet={!isPhone} onAskIvi={openIvi} iviUnavailable={!copilot.guideAvailable&&!todayRequest}/>
                </motion.div>

            </div>}

            {/* Locally hosted route-owned modal (same self-contained pattern as the
                context FAB's modals below) — keeps the '/' New-request tap honest. */}
            <AnimatePresence>
                {routeModal === 'emergency' && (
                    <EmergencyRequestModal isOpen onClose={() => setRouteModal(null)} mode="create" />
                )}
            </AnimatePresence>
        </>
    );
};
