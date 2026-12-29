import { navigationIdentity } from './navigationIdentity';
import {
    Home, MapPin, FileCheck, BarChart3, ClipboardList,
    Stethoscope, Calendar, Hospital, Ambulance,
    Users, Newspaper, Headphones, Shield, Mail, FolderKanban, Handshake, Settings,
    Wallet, DollarSign, Building2
} from 'lucide-react';

/**
 * Role-based access levels for comparison
 */
export const ROLE_LEVELS = {
    admin: 100,
    org_admin: 80,
    sponsor: 60,
    provider: 40,
    viewer: 20,
};

/**
 * Navigation items configuration
 * permissions:
 * - minRole: Minimum role level required (from ROLE_LEVELS)
 * - resource: The resource name for fine-grained permission checks (can(action, resource))
 * - scopes: ['global', 'org'] - whether this item is visible globally or only for org/admin users
 */
export const NAV_CONFIG = {
    main: [
        { id: 'home', path: '/', icon: navigationIdentity('/').icon, label: 'Today', resource: 'dashboard', minRole: 'viewer', additionalRoles: ['dispatcher'] },
        { id: 'map', path: '/map', icon: navigationIdentity('/map').icon, label: 'Live Map', resource: 'map', minRole: 'provider', excludedRoles: ['sponsor'], additionalRoles: ['dispatcher'] },
        { id: 'analytics', path: '/analytics', icon: navigationIdentity('/analytics').icon, label: 'Stats', resource: 'analytics', minRole: 'provider' },
    ],
    ops: {
        id: 'ops',
        label: 'Care',
        icon: Handshake,
        items: [
            // Provider-accessible items (scoped to their own records). Responder
            // providers never appear in visits (no doctor_name rows) -- Visits is a
            // dead-end for them, so the responder set is excluded here exactly like
            // the mobile dock's driver slate (persona canon, PERSONA_MATRIX S3.3).
            { id: 'visits', path: '/visits', icon: navigationIdentity('/visits').icon, label: 'Visits', resource: 'visits', minRole: 'provider', excludedRoles: ['sponsor'], excludedProviderTypes: ['driver', 'paramedic', 'ambulance', 'ambulance_service'] },
            { id: 'emergencies', path: '/emergencies', icon: navigationIdentity('/emergencies').icon, label: 'Requests', resource: 'emergency_requests', minRole: 'provider', excludedRoles: ['sponsor'], additionalRoles: ['dispatcher'] },

            // Org Admin+ items (fleet/network management)
            { id: 'hospitals', path: '/hospitals', icon: navigationIdentity('/hospitals').icon, label: 'Hospitals', resource: 'hospitals', minRole: 'org_admin' },
            { id: 'ambulances', path: '/ambulances', icon: navigationIdentity('/ambulances').icon, label: 'Ambulances', resource: 'ambulances', minRole: 'org_admin' },
            { id: 'doctors', path: '/doctors', icon: navigationIdentity('/doctors').icon, label: 'Roster', resource: 'doctors', minRole: 'org_admin' },
        ]
    },
    mgmt: {
        id: 'mgmt',
        label: 'Admin',
        icon: FolderKanban,
        items: [
            // Provider-accessible (submit support, read own tickets)
            { id: 'support', path: '/support-tickets', icon: navigationIdentity('/support-tickets').icon, label: 'Support', resource: 'support', minRole: 'provider', excludedRoles: ['sponsor'] },
            { id: 'news', path: '/health-news', icon: navigationIdentity('/health-news').icon, label: 'Health News', resource: 'news', minRole: 'org_admin' },

            // Org Admin+ items
            { id: 'verification', path: '/verification', icon: navigationIdentity('/verification').icon, label: 'Approvals', resource: 'verification', minRole: 'org_admin' },
            { id: 'users', path: '/users', icon: navigationIdentity('/users').icon, label: 'Users', resource: 'users', minRole: 'org_admin' },
            { id: 'organizations', path: '/organizations', icon: navigationIdentity('/organizations').icon, label: 'Organizations', resource: 'organizations', minRole: 'admin' },
            { id: 'subscriptions', path: '/subscriptions', icon: navigationIdentity('/subscriptions').icon, label: 'Email Subscribers', resource: 'subscriptions', minRole: 'admin' },
        ]
    },
    finance: {
        id: 'finance',
        label: 'Payments',
        icon: DollarSign,
        items: [
            { id: 'wallet', path: '/wallet', icon: navigationIdentity('/wallet').icon, label: 'Payments', resource: 'wallet', minRole: 'org_admin' },
            { id: 'pricing', path: '/pricing', icon: navigationIdentity('/pricing').icon, label: 'Pricing', resource: 'pricing', minRole: 'org_admin' },
            { id: 'insurance', path: '/insurance', icon: navigationIdentity('/insurance').icon, label: 'Insurance', resource: 'insurance', minRole: 'admin' },
        ]
    },
    user: {
        id: 'user',
        label: 'Account',
        icon: Settings,
        items: [
            { id: 'settings', path: '/settings', icon: navigationIdentity('/settings').icon, label: 'Settings', resource: 'settings', minRole: 'viewer', additionalRoles: ['dispatcher'] },
        ]
    }
};

/**
 * Filters navigation items based on user's role and permissions
 */
export const getAccessibleNav = (userProfile, canHelper) => {
    const role = userProfile?.role || 'viewer';
    const userLevel = ROLE_LEVELS[role] || 0;

    const isItemAccessible = (item) => {
        if (item.excludedRoles?.includes(role)) {
            return false;
        }

        if (item.additionalRoles?.includes(role)) {
            return true;
        }

        // Sub-persona exclusion from the existing profiles.provider_type signal
        // (driver-lens precedent) -- providers only; operators keep the full tree.
        if (role === 'provider' && item.excludedProviderTypes?.includes(userProfile?.provider_type)) {
            return false;
        }

        // 1. Check minimum role level - this is the primary filter
        if (item.minRole) {
            const minLevel = ROLE_LEVELS[item.minRole] || 0;
            if (userLevel < minLevel) {
                return false;
            }
        }

        // 2. Fine-grained permissions are optional - only check if canHelper exists and resource is defined
        // But don't block if canHelper returns false - role level is the primary determinant
        if (canHelper && item.resource) {
            canHelper('view', item.resource);
            // The capability result does not narrow navigation; route and receiver checks remain authoritative.
        }

        return true;
    };

    const filteredMain = NAV_CONFIG.main.filter(isItemAccessible);

    const filteredOps = {
        ...NAV_CONFIG.ops,
        items: NAV_CONFIG.ops.items.filter(isItemAccessible)
    };

    const filteredMgmt = {
        ...NAV_CONFIG.mgmt,
        items: NAV_CONFIG.mgmt.items.filter(isItemAccessible)
    };

    const filteredFinance = {
        ...NAV_CONFIG.finance,
        items: NAV_CONFIG.finance.items.filter(isItemAccessible)
    };

    const filteredUser = {
        ...NAV_CONFIG.user,
        items: NAV_CONFIG.user.items.filter(isItemAccessible)
    };

    return {
        main: filteredMain,
        ops: filteredOps.items.length > 0 ? filteredOps : null,
        mgmt: filteredMgmt.items.length > 0 ? filteredMgmt : null,
        finance: filteredFinance.items.length > 0 ? filteredFinance : null,
        user: filteredUser.items.length > 0 ? filteredUser : null,
    };
};

// A hospital's fleet is a child workspace in the user journey even though
// it reuses the existing authorized ambulances route. This changes wayfinding
// only; the route and record receivers still enforce the actual permissions.
export const hospitalFleetParentPath = (location, role) => {
  const id=location?.state?.hospitalId;
  return ['admin','org_admin'].includes(role) && location?.pathname==='/ambulances' &&
    typeof id==='string' && /^[0-9a-f]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)
    ? `/hospitals?id=${id}` : null;
};

// Compact avatar menu uses the same operator hierarchy as the dock and broad
// navigation, without changing role gates or exposing duplicate destinations.
export const getMobileMenuNavigation = (accessibleNav, preference) => {
    const items = ['main', 'ops', 'mgmt', 'finance'].flatMap(key =>
        key === 'main' ? (accessibleNav.main || []) : (accessibleNav[key]?.items || []));
    const priority = ['home', 'hospitals', 'emergencies', 'map', 'analytics', 'doctors'];
    const primary = priority.map(id => items.find(item => item.id === id)).filter(Boolean);
    const favorite = items.find(item => item.path === preference?.favoritePath);
    // Keep baseline primary destinations present; a learned favorite may join them.
    if (favorite && !primary.includes(favorite)) primary.splice(Math.min(3, primary.length), 0, favorite);
    const rank = item => {
        const index = preference?.rankedPaths?.indexOf(item.path) ?? -1;
        return index < 0 ? Number.MAX_SAFE_INTEGER : index;
    };
    return {
        primary: [...primary.slice(0,2), ...primary.slice(2).sort((a,b) => rank(a)-rank(b))],
        more: items.filter(item => !primary.includes(item)).sort((a,b) => rank(a)-rank(b)),
    };
};
