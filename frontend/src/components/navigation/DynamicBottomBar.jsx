import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { TapButton } from '../mobile/canon/Tap';
import { TapLink } from '../mobile/canon/TapLink';
import { mobileMotion } from '../mobile/mobileMotion';
import { useNavigation } from '../../contexts/NavigationContext';
import { getMobileNavigationItems, getPhoneNavigationItems } from '../../config/mobileNavigation';
import { useLayout } from '../../contexts/LayoutContext';
import { useAuth } from '../../contexts/AuthContext';
import { usePageActions } from '../../contexts/PageActionsContext';
import { useContextAction } from '../../hooks/useContextAction';
import { useSupportTickets } from '../../hooks/useSupportTickets';
import { DockGlyph } from './DockGlyph';
import { PhoneDock } from './PhoneDock';
import { useLocation, useNavigate } from 'react-router-dom';
import {
    EmergencyRequestModal,
    UserModal,
    HospitalModal,
    AmbulanceModal,
    DoctorModal,
    SupportTicketModal,
    SubscriptionModal
} from '../modals/index';
import { getRouteOwnedMobileAction } from '../../config/mobileRouteActions';
import { routeOwnsShellAction } from '../../config/routeActionOwnership';
import { hospitalFleetParentPath } from '../../config/navigation';

// Route and role decisions live in mobileRouteActions so this component only owns
// dock rendering, navigation, and the small set of locally hosted command modals.
export const DynamicBottomBar = () => {
    const { usesCompactNavigation } = useNavigation();

    if (!usesCompactNavigation) return null;

    return <DynamicBottomBarContent />;
};

const DynamicBottomBarContent = () => {
    const { isPhone } = useNavigation();
    const { isScrolledDown, pageShellConfig } = useLayout();
    const { profile, can } = useAuth();
    const { pageAction } = usePageActions();
    const location = useLocation();
    const userRole = profile?.role || 'viewer';
    const fleetParentPath=hospitalFleetParentPath(location,userRole);
    const routeOwnsAction = routeOwnsShellAction(location.pathname);
    const hideContextFab = Boolean(pageShellConfig?.hideFab) || routeOwnsAction;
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
    const showAnyAction = !isPhone && (Boolean(routeOwnedAction) || !hideContextFab);
    useEffect(()=>{if(!isPhone||!routeOwnedAction)return;const run=()=>routeOwnedAction.action?.();window.addEventListener('phoneRouteActionRequested',run);return()=>window.removeEventListener('phoneRouteActionRequested',run);},[isPhone,routeOwnedAction]);

    // provider_type routes responder providers (driver/paramedic/ambulance) to the
    // driver slate; the current path lets the LAST slot morph into the current page
    // when off-slate (wayfinding rule, 2026-07-09).
    const navItems = fleetParentPath ? getMobileNavigationItems(userRole, profile?.provider_type, '/hospitals') : getMobileNavigationItems(userRole, profile?.provider_type, location.pathname);


    return (
        <>
            <div
                id="dynamic-bottom-bar"
                onFocusCapture={()=>setDockFocused(true)}
                onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setDockFocused(false);}}
                className="fixed left-0 right-0 flex justify-center z-50 pointer-events-none"
                style={{ bottom: 'calc(var(--safe-bottom, 0px) + 14px)' }}
            >
                {!dockHidden && <div data-compact-dock-wash aria-hidden="true"/>}
                <motion.div data-compact-dock-content data-dock-hidden={dockHidden}
                    initial={false}
                    animate={{ y: reduceMotion ? 0 : dockHidden ? 20 : 0, opacity: dockHidden ? 0 : 1 }}
                    transition={reduceMotion?{duration:0}:mobileMotion.base}
                    className={`w-full max-w-3xl flex items-center gap-2 pointer-events-none ${showAnyAction ? 'justify-between' : 'justify-center'}`}>
                    {/* One labeled, role-aware navigation island, one route-owned action. */}
                    {isPhone ? <PhoneDock items={getPhoneNavigationItems(userRole,profile?.provider_type,fleetParentPath?'/hospitals':location.pathname)} activePath={fleetParentPath?'/hospitals':location.pathname} reduceMotion={reduceMotion}/> : <nav className="compact-dock-island chrome-glass"
                        style={{'--dock-slots':navItems.length}}
                        aria-label="Primary mobile">
                        {navItems.map((item) => {
                            const activePath = fleetParentPath ? '/hospitals' : location.pathname;
                            const isActive = activePath === item.path || (item.path !== '/' && activePath.startsWith(item.path+'/'));
                            const visibleLabel = {ambulances:'Fleet',organizations:'Orgs',subscriptions:'Mail'}[item.id] || item.label;
                            return (
                                <TapLink
                                    key={item.id}
                                    to={item.path}
                                    aria-label={visibleLabel === item.label ? item.label : visibleLabel + ' · ' + item.label}
                                    aria-current={isActive ? 'page' : undefined}
                                    data-state={isActive ? 'active' : 'idle'}
                                    className="compact-dock-tab"
                                >
                                    {isActive && <motion.span
                                        data-dock-indicator aria-hidden="true"
                                        layoutId={reduceMotion?undefined:'compact-dock-current'}
                                        initial={false} transition={reduceMotion?{duration:0}:mobileMotion.spring}
                                        className="compact-dock-indicator"
                                    />}
                                    <DockGlyph id={item.id}/>
                                    <span aria-hidden="true" className="compact-dock-label">{visibleLabel}</span>
                                </TapLink>
                            );
                        })}
                    </nav>}

                    {!isPhone && (routeOwnedAction ? (
                        <RouteOwnedBottomAction actionConfig={routeOwnedAction} isScrolledDown={dockHidden} />
                    ) : (
                        !hideContextFab && <DynamicBottomAction isScrolledDown={dockHidden} />
                    ))}
                </motion.div>

            </div>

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

const RouteOwnedBottomAction = ({ actionConfig, isScrolledDown }) => {
    const usesUtilityTone = actionConfig.color === 'utility';

    return (
        <DockAction actionConfig={actionConfig} usesUtilityTone={usesUtilityTone}/>
    );
};

// Both contextual and route-owned actions use the same material and feedback;
// route ownership and existing semantic action colors are not changed.
const DockAction = ({actionConfig,usesUtilityTone=actionConfig.color==='utility'}) => (
    <TapButton
        onClick={actionConfig.action}
        className={`compact-dock-action ${usesUtilityTone?'chrome-glass text-muted-foreground':'text-primary-foreground'}`}
        style={usesUtilityTone ? undefined : {
            background: actionConfig.color === 'staff'
                ? 'hsl(var(--primary))'
                : actionConfig.color === 'destructive'
                    ? 'hsl(var(--destructive))'
                    : 'hsl(var(--primary))',
        }}
        aria-label={actionConfig.label || 'Open action'}
        title={actionConfig.label || 'Open action'}
    >
        <actionConfig.icon aria-hidden="true" className="h-6 w-6" />
    </TapButton>
);

const DynamicBottomAction = ({ isScrolledDown }) => {
    const [modalStates, setModalStates] = useState({
        emergency: false,
        user: false,
        hospital: false,
        ambulance: false,
        doctor: false,
        supportTicket: false,
        subscription: false,
        emailActions: false
    });

    const openModal = (type) => {
        setModalStates(prev => ({ ...prev, [type]: true }));
    };

    const closeModal = (type) => {
        setModalStates(prev => ({ ...prev, [type]: false }));
    };

    const { createTicket } = useSupportTickets({ autoFetch: false, autoSubscribe: false, quiet: true });
    const actionConfig = useContextAction(openModal);

    const TICKET_PRIORITIES = [
        { value: 'low', label: 'Low', color: 'blue' },
        { value: 'normal', label: 'Normal', color: 'green' },
        { value: 'high', label: 'High', color: 'orange' },
        { value: 'urgent', label: 'Urgent', color: 'red' }
    ];

    const TICKET_CATEGORIES = [
        'general', 'technical', 'billing', 'account', 'feature_request', 'bug_report', 'medical'
    ];

    return (
        <>
            <DockAction actionConfig={actionConfig}/>

            {/* Modals */}
            <AnimatePresence>
                {Object.entries(modalStates).map(([key, isOpen]) => {
                    if (!isOpen) return null;
                    const props = { isOpen, onClose: () => closeModal(key) };
                    switch (key) {
                        case 'emergency': return <EmergencyRequestModal key={key} {...props} mode="create" />;
                        case 'user': return <UserModal key={key} {...props} />;
                        case 'hospital': return <HospitalModal key={key} {...props} />;
                        case 'ambulance': return <AmbulanceModal key={key} {...props} />;
                        case 'doctor': return <DoctorModal key={key} {...props} />;
                        case 'supportTicket':
                            return (
                                <SupportTicketModal
                                    key={key}
                                    {...props}
                                    onSave={createTicket}
                                    mode="create"
                                    priorities={TICKET_PRIORITIES}
                                    categories={TICKET_CATEGORIES}
                                />
                            );
                        case 'subscription': return <SubscriptionModal key={key} {...props} mode="create" />;
                        case 'emailActions': return <SubscriptionModal key={key} {...props} mode="emailActions" />;
                        default: return null;
                    }
                })}
            </AnimatePresence>
        </>
    );
};
