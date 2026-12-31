import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { usePageData } from '../../contexts/PageDataContext';
import { usePageActions } from '../../contexts/PageActionsContext';
import { usePageFooter, usePageHeader, usePageShell } from '../../contexts/LayoutContext';
import { createDashboardExplainRequest } from '../../features/copilot';
import { getConsoleModuleRailItems } from '../../config/consoleModuleRail';
import { routeFeedbackMs } from '../console/WorkspaceStage';
import { MobileToday } from '../mobile/MobileToday';
import { TodayDesktopView } from './today/TodayDesktopView';
import {
  buildActionRows,
  buildGlanceItems,
  buildToday,
  countOrNull,
  resolveTodayProviderCount,
} from './today/todayModel';
import { getTodayRoleCopy } from './today/todayRoleModel';
import { useTodayRoleKind } from './today/useTodayRoleKind';
import { useTodayReadiness } from './today/useTodayReadiness';
import { useTodayWeekday } from './today/useTodayWeekday';
import { OrganizationSetupCard } from './today/OrganizationSetupCard';
import {TodayInvitationDeck} from '../../features/walkthrough/WalkthroughProvider';
import { buildTodayCardDeck } from './today/todayCardDeck';
import { useTodayCardSignals } from './today/useTodayCardSignals';
import { getTodayQuickActions } from './today/todayQuickActionsModel';

export {
  ROLE_COPY,
  buildActionRows,
  buildGlanceItems,
  buildToday,
  resolveTodayProviderCount,
} from './today/todayModel';

export function getTodayModuleRailItems(roleKind = 'viewer') {
  return getConsoleModuleRailItems(roleKind);
}

export const TodayHome = ({ role }) => {
  const navigate = useNavigate();
  const { registerPageAction } = usePageActions();
  const roleKind = useTodayRoleKind(role);
  const weekdayTitle = useTodayWeekday();
  // Profile-derived honesty signals (same flow as the driver lens: read the profile
  // once here, hand the builders plain params). isSkippedOnboarding is optional so
  // bare renders without an AuthContext provider stay on the plain-viewer copy.
  const { profile, isSkippedOnboarding, demoRoster, isIsolatedDemo } = useAuth();
  const providerType = profile?.provider_type;
  const quickActions = useMemo(() => getTodayQuickActions(profile), [profile]);
  const skippedOnboarding = roleKind === 'viewer' && Boolean(isSkippedOnboarding?.());
  const orgUnlinked = roleKind === 'org_admin' && Boolean(profile) && !profile.organization_id;
  const {
    emergencyStats,
    verificationData,
    doctorsStats,
    visitsStats,
    userData,
    loading,
    domainLoading,
    domainFetching,
    useMockData,
    domainErrors,
    refreshAllData,
  } = usePageData();
  React.useLayoutEffect(() => registerPageAction({
    route: '/',
    icon: RefreshCw,
    label: 'Refresh today',
    color: 'utility',
    action: refreshAllData,
  }), [refreshAllData, registerPageAction]);
  // Presentation fork only: no provider (contract test's bare render) resolves to the
  // context default {} -> isMobile undefined -> desktop render.
  const { isPhone, isTablet } = useNavigation();
  const [routingPath, setRoutingPath] = useState(null);
  const [routingIntent, setRoutingIntent] = useState(null);
  // Manual refresh state: navigation-only stays intact - refreshAllData is the
  // PageDataContext owner re-running its own fetchers, not a page-owned read.
  const [pageRefreshing, setPageRefreshing] = useState(false);
  const handleRefresh = useCallback(async () => {
    if (pageRefreshing) return;
    setPageRefreshing(true);
    try {
      await refreshAllData?.();
    } finally {
      setPageRefreshing(false);
    }
  }, [pageRefreshing, refreshAllData]);

  const todayDomainErrors = {
    admin: ['emergency', 'verification', 'doctors', 'users'],
    org_admin: ['emergency', 'doctors', 'users'],
    dispatcher: ['emergency'],
    provider: ['emergency', 'visits'],
    driver: ['emergency'],
    sponsor: ['analytics'],
    viewer: [],
  };
  const todayDomains = roleKind === 'provider' && providerType === 'pharmacy'
    ? ['emergency'] : todayDomainErrors[roleKind] || todayDomainErrors.viewer;
  const hasTodayDataError = todayDomains
    .some((domain) => domain !== 'visits' && Boolean(domainErrors?.[domain]));
  // C1 loading truth: domainLoading is PageData's per-domain first-load map (fetching
  // with nothing renderable yet). The legacy coarse loading-map clause stays alive so
  // existing consumers of that map keep driving the same not-live fold.
  const hasTodayInitialLoading = todayDomains
    .some((domain) => Boolean(domainLoading?.[domain]));
  const hasTodayLoading = hasTodayInitialLoading
    || todayDomains.some((domain) => Boolean(loading?.[domain]));
  const live = !useMockData && !hasTodayDataError && !hasTodayLoading;
  // T3 gate: honest loading presentation only during a true first load -- never over
  // an error, mock data, or a background refetch (those keep their own voices).
  const isTodayInitialLoading = hasTodayInitialLoading && !hasTodayDataError && !useMockData;
  // Background refetch signal (drives the mobile Updating pill; desktop adds no new
  // chrome for it -- the header refresh affordance already owns that surface).
  const isFetching = !hasTodayLoading && todayDomains.some((domain) => Boolean(domainFetching?.[domain]));
  const roleCopy = getTodayRoleCopy(roleKind, providerType);
  const readinessRecommendation = useTodayReadiness(profile, live && !isFetching && !isIsolatedDemo && quickActions.some(item=>item.path==='/ambulances'));

  const emergencyReviewCount = countOrNull(emergencyStats?.pending_approval ?? emergencyStats?.pending, live) ?? 0;
  const reportedActiveCount = countOrNull(
    roleKind === 'driver' ? emergencyStats?.mine : emergencyStats?.active,
    live,
  );
  const emergencyActiveCount = reportedActiveCount ?? 0;
  const approvalCount = roleKind === 'admin' && verificationData?.pending != null ? countOrNull(verificationData.pending, live) : null;
  const visitCount = domainErrors?.visits ? null : countOrNull(visitsStats?.today, live);
  const visitUnavailableReason = domainErrors?.visits?.includes('No clinician identity')
    ? 'No clinician identity is linked to this account. Ask your administrator to link it.' : null;
  const providerCount = resolveTodayProviderCount({ doctorsStats, userData, live });

  const today = useMemo(() => {
    const built = buildToday({
      roleKind,
      live,
      emergencyReviewCount,
      emergencyActiveCount,
      approvalCount,
      visitCount,
      providerType,
      visitUnavailableReason,
      providerCount,
      skippedOnboarding,
      orgUnlinked,
    });
    // T3 honest first load: keep the not-live layout, speak "loading" not "retry".
    if (!isTodayInitialLoading) return built;
    return { ...built, status: 'Loading today', tone: 'muted' };
  }, [approvalCount, emergencyActiveCount, emergencyReviewCount, isTodayInitialLoading, live, orgUnlinked, providerCount, roleKind, skippedOnboarding, visitCount, providerType, visitUnavailableReason]);

  const glanceItems = useMemo(() => {
    const built = buildGlanceItems({
      roleKind,
      live,
      emergencyReviewCount,
      emergencyActiveCount: reportedActiveCount,
      approvalCount,
      visitCount,
      providerType,
      visitUnavailableReason,
      providerCount,
      skippedOnboarding,
      orgUnlinked,
    });
    // T3 honest first load: counts are unknown, so say so -- em-dash placeholders in a
    // muted tone instead of the retry voice.
    if (!isTodayInitialLoading) return built;
    return built.map((item) => ({ ...item, value: '\u2014', tone: 'muted' }));
  }, [approvalCount, reportedActiveCount, emergencyReviewCount, isTodayInitialLoading, live, orgUnlinked, providerCount, roleKind, skippedOnboarding, visitCount, providerType, visitUnavailableReason]);

  const cardDeck = useMemo(() => buildTodayCardDeck({
    roleKind, providerType, live, emergencyStats, approvalCount, visitCount,
    doctorCount: countOrNull(doctorsStats?.totalDoctors ?? doctorsStats?.total, live),
    orgUnlinked, skippedOnboarding,
  }), [roleKind, providerType, live, emergencyStats, approvalCount, visitCount, doctorsStats, orgUnlinked, skippedOnboarding]);
  const metricCards = useTodayCardSignals(cardDeck, profile?.id ? [profile.id, profile.organization_id, roleKind, providerType, isIsolatedDemo].join(':') : null, live);

  const headerAction = useMemo(() => (
    <span className="hidden md:inline-flex items-center gap-2">
      {/* Manual refresh (section 1.6 loading truth): every data page gets a refresh affordance. */}
      <button
        type="button"
        onClick={handleRefresh}
        disabled={pageRefreshing}
        aria-label={pageRefreshing ? 'Refreshing today' : 'Refresh today'}
        className="flex h-7 w-7 items-center justify-center rounded-pill bg-card/70 text-muted-foreground transition-all hover:bg-foreground/10 hover:text-foreground active:scale-95 disabled:opacity-60"
      >
        <RefreshCw className={`h-3.5 w-3.5 ${pageRefreshing ? 'animate-spin' : ''}`} />
      </button>
    </span>
  ), [handleRefresh, pageRefreshing]);

  usePageHeader(weekdayTitle, headerAction);
  usePageFooter(null, 'status', false);
  usePageShell({ bleed: true, hideFab: true });

  const rows = useMemo(() => {
    const built = buildActionRows({
      canAddPending: Boolean(demoRoster),
      roleKind,
      live,
      emergencyReviewCount,
      emergencyActiveCount,
      approvalCount,
      visitCount,
      providerType,
      visitUnavailableReason,
      providerCount,
      roleCopy,
      loading,
      skippedOnboarding,
      orgUnlinked,
    });
    // T3 honest first load: the open-role-page row spins (DetailRow's Loader2 path)
    // while the first fetch is genuinely still in flight.
    if (!isTodayInitialLoading) return built;
    return built.map((row) => (row.id === 'open-role-page' ? { ...row, loading: true } : row));
  }, [approvalCount, emergencyActiveCount, emergencyReviewCount, isTodayInitialLoading, live, loading, orgUnlinked, providerCount, roleCopy, roleKind, skippedOnboarding, visitCount, providerType, visitUnavailableReason, demoRoster]);

  const routeTimerRef = useRef(null);
  const handleAction = useCallback((path, intent) => {
    if (!path) return;
    // First click wins: ignore while a route transition is already acknowledged, so a
    // double-click (or a second target) can never queue two navigations.
    if (routingPath || routeTimerRef.current !== null) return;
    setRoutingPath(path);
    const requestScope = path === '/emergencies' && ['pending','active','all'].includes(intent?.requestScope) ? intent.requestScope : null;
    setRoutingIntent(intent?.source || null);
    // Load the existing lazy Requests route while the in-place feedback is visible.
    // The same import is used by AppRoutes; do not fetch data or mutate any request here.
    const routeReady = path === '/emergencies'
      ? import('./EmergencyRequestsPage').catch(() => undefined)
      : Promise.resolve();
    routeTimerRef.current = window.setTimeout(() => {
      routeReady.then(() => {
        if (routeTimerRef.current === null) return;
        routeTimerRef.current = null;
        if (requestScope) navigate(path + '?scope=' + requestScope);
        else navigate(path);
        // Same-route navigations don't unmount us - reset so the spinner never sticks.
        setRoutingPath(null);
        setRoutingIntent(null);
      });
    }, routeFeedbackMs);
  }, [navigate, routingPath]);

  useEffect(() => () => {
    if (routeTimerRef.current !== null) window.clearTimeout(routeTimerRef.current);
    routeTimerRef.current = null;
  }, []);

  const copilotRequest = useMemo(() => createDashboardExplainRequest({
    today,
    live,
    glanceItems,
    roleKind,
    profile,
  }), [glanceItems, live, roleKind, today, profile]);

  const todayPanelContext = useMemo(() => ({
    page: 'today',
    copilotRequest,
    roleKind,
    roleLabel: roleCopy.label,
    live,
    loading: hasTodayLoading,
    hasError: hasTodayDataError || useMockData,
    today: {
      headline: today.headline,
      status: today.status,
      primaryAction: today.primaryAction,
      path: today.path,
      sheetTitle: today.sheetTitle,
      sheetHint: today.sheetHint,
      tone: today.tone,
    },
    glanceItems,
    rows,
    counts: {
      requests: emergencyReviewCount,
      activeRequests: emergencyActiveCount,
      approvals: approvalCount,
      visits: visitCount,
      staff: providerCount,
    },
    routingPath,
    onNavigate: handleAction,
  }), [
    approvalCount,
    copilotRequest,
    emergencyActiveCount,
    emergencyReviewCount,
    glanceItems,
    handleAction,
    hasTodayDataError,
    hasTodayLoading,
    live,
    providerCount,
    roleCopy.label,
    roleKind,
    routingPath,
    rows,
    today.headline,
    today.path,
    today.primaryAction,
    today.sheetHint,
    today.sheetTitle,
    today.status,
    today.tone,
    useMockData,
    visitCount,
  ]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;

    const publishTodayRouteContext = () => {
      window.dispatchEvent(new CustomEvent('todayRouteContextUpdated', {
        detail: todayPanelContext,
      }));
    };

    publishTodayRouteContext();
    window.addEventListener('requestTodayRouteContext', publishTodayRouteContext);

    return () => {
      window.removeEventListener('requestTodayRouteContext', publishTodayRouteContext);
    };
  }, [todayPanelContext]);

  // One role-scoped Today presentation owns recommendations on every device.
  // Only the desktop container and the available-width layout differ.
  const adaptiveView = !isPhone;
  return (
    <OrganizationSetupCard profile={profile} live={live} staffCount={live&&(providerCount>0||[doctorsStats?.totalDoctors,doctorsStats?.total,userData?.statistics?.roleDistribution?.provider].some(value=>value!=null&&value!==''&&countOrNull(value,live)===0))?providerCount:null} onAction={handleAction}>
      {(setupContent,onDeferSetup)=>{
        const props = {
          adaptiveTablet: adaptiveView, weekdayTitle,
          today, glanceItems, metricCards, quickActions, invitationContent:<TodayInvitationDeck setupContent={setupContent}/>, onDeferSetup, rows, readinessRecommendation, live,
          role: roleCopy, loading: isPhone || isTablet ? hasTodayInitialLoading : isTodayInitialLoading, isFetching,
          routingPath, routingIntent, refreshing: pageRefreshing, onAction: handleAction, onRefresh: handleRefresh,
        };
        return isPhone || isTablet
          ? <MobileToday {...props} />
          : <TodayDesktopView {...props}/>;
      }}
    </OrganizationSetupCard>
  );
};

export default TodayHome;
