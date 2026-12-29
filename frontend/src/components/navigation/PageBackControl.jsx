import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useRouteBackHistory } from '../../app/RouteBackHistory';
import { TapButton } from '../mobile/canon/Tap';

export const getRouteLabel = (pathname) => {
        if (!pathname) return 'Home';
        if (pathname === '/') return 'Home';
        if (pathname==='/search') return 'Search';
        if (pathname==='/notifications') return 'Notifications';
        if (pathname.startsWith('/map')) return 'Map';
        if (pathname.startsWith('/analytics')) return 'Analytics';
        if (pathname.startsWith('/hospitals')) return 'Hospitals';
        if (pathname.startsWith('/ambulances')) return 'Ambulances';
        if (pathname.startsWith('/doctors')) return 'Roster';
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


// A filled returning arrow is reserved for stack navigation, not row disclosure.
// Drawn on the Console's 24px icon grid, with no enclosing surface.
export function PageBackGlyph({ size = 20, className = '' }) {
    return <svg data-page-back-glyph="true" aria-hidden="true" focusable="false"
      width={size} height={size} viewBox="0 0 24 24" fill="currentColor" className={className}>
      <path d="M10.6 3.6a.7.7 0 0 0-1.15-.53L1.7 9.58a.7.7 0 0 0 0 1.07l7.75 6.5a.7.7 0 0 0 1.15-.53v-3.8h5.28c2.77 0 4.56 1.54 4.56 3.94 0 1.4-.58 2.66-1.62 3.62a.43.43 0 0 0 .45.7c2.18-.85 3.6-3.08 3.6-6.04 0-4.54-3.3-7.52-7.72-7.52H10.6V3.6Z"/>
    </svg>;
}

// The same leading page-back affordance for dashboard and standalone routes.
export function PageBackControl({ parentPath, className = '', desktop, safeStack = false, beforeBack }) {
    const navigate = useNavigate();
    const previousPath = useRouteBackHistory();
    const safePrevious=safeStack&&['/unauthorized','/login','/register','/onboarding'].includes(previousPath)?null:previousPath;
    return <TapButton
      onClick={event => { if(beforeBack?.(event))return; parentPath ? navigate(parentPath) : safePrevious ? navigate(-1) : navigate('/'); }}
      className={`h-[44px] w-[44px] inline-flex items-center justify-center shrink-0 text-[hsl(var(--spark)/0.9)] ${className}`}
      aria-label="Go back"
      title="Back"
      data-header-back="true"
      data-desktop-back={desktop ? true : undefined}
    >
      <PageBackGlyph className="shrink-0" />
    </TapButton>;
}
