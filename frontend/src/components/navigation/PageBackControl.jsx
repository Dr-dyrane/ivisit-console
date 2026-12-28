import React from 'react';
import { ChevronLeft } from 'lucide-react';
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


// The same leading page-back affordance for dashboard and standalone routes.
export function PageBackControl({ parentPath, className = '', desktop, safeStack = false }) {
    const navigate = useNavigate();
    const previousPath = useRouteBackHistory();
    const safePrevious=safeStack&&['/unauthorized','/login','/register','/onboarding'].includes(previousPath)?null:previousPath;
    return <TapButton
      onClick={() => parentPath ? navigate(parentPath) : safePrevious ? navigate(-1) : navigate('/')}
      className={`h-[44px] w-[44px] inline-flex items-center justify-center shrink-0 text-[hsl(var(--spark)/0.9)] ${className}`}
      aria-label="Go back"
      title="Back"
      data-header-back="true"
      data-desktop-back={desktop ? true : undefined}
    >
      <ChevronLeft className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
    </TapButton>;
}
