import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';
import { DESKTOP_BREAKPOINT, getViewportState } from '../config/breakpoints';

import { useAuth } from './AuthContext';
import { demoPreviewEnabled } from '../lib/supabase';
import { NavigationMetricsContext } from './NavigationMetricsContext';
import { exactRowCount } from '../config/rowSemantics';
import { getAccessibleNav } from '../config/navigation';
import { adaptiveScope, adaptivePolicy, emptyNavigationHistory, readNavigationHistory, writeNavigationHistory,
  recordNavigationVisit, navigationPreference } from '../config/adaptiveNavigation';

const NavigationContext = createContext({});

export const AuthorizedNavigationVisit = ({ path, children }) => {
  const { recordAuthorizedVisit } = useNavigation();
  useEffect(() => { recordAuthorizedVisit?.(path); }, [path, recordAuthorizedVisit]);
  return children;
};

export const useNavigation = () => {
  const context = useContext(NavigationContext);
  if (!context) {
    throw new Error('useNavigation must be used within NavigationProvider');
  }
  return context;
};

export const NavigationProvider = ({ children }) => {
  // Lazy-init from the real viewport so the FIRST frame is already correct.
  // useState(false) + measure-in-effect gave every mobile mount one desktop-tree
  // frame (desktop entrances started, then the isMobile fork replaced them — the
  // "stacking/skew on mount" defect). typeof window guard keeps tests/SSR safe.
  const [viewport, setViewport] = useState(() => getViewportState(
    typeof window === 'undefined' ? null : window.innerWidth,
  ));
  const [sidebarOpen, setSidebarOpen] = useState(() => (
    typeof window === 'undefined' || window.innerWidth >= DESKTOP_BREAKPOINT
  ));
  const [currentPage, setCurrentPage] = useState('');

  useEffect(() => {
    const handleResize = () => {
      const nextViewport = getViewportState(window.innerWidth);
      setViewport(nextViewport);

      if (nextViewport.isDesktop) {
        setSidebarOpen(true);
      } else {
        setSidebarOpen(false);
      }
    };

    handleResize();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const auth = useAuth();
  const scope = adaptiveScope(auth, demoPreviewEnabled);
  const policy = useMemo(() => adaptivePolicy(getAccessibleNav(auth.profile, auth.can), auth.profile?.role, auth.profile?.provider_type),
    [auth.profile, auth.can]);
  const [learning, setLearning] = useState(() => ({ scope, history: readNavigationHistory(scope, policy) }));
  const current = learning.scope === scope ? learning : { scope, history: readNavigationHistory(scope, policy) };
  if (learning.scope !== scope) setLearning(current);
  useEffect(() => { if (learning.scope === scope) writeNavigationHistory(scope, learning.history); }, [learning, scope]);
  const recordAuthorizedVisit = useCallback(path => {
    if (!scope) return;
    setLearning(previous => {
      if (previous.scope !== scope) return previous;
      const history = recordNavigationVisit(previous.history, policy, path);
      return history === previous.history ? previous : { scope, history };
    });
  }, [scope, policy]);
  const resetAdaptiveNavigation = useCallback(() => {
    if (!scope) return;
    setLearning(previous => previous.scope === scope ? { scope, history: { ...emptyNavigationHistory(), lastId: previous.history.lastId } } : previous);
  }, [scope]);
  const adaptiveNavigation = useMemo(() => navigationPreference(current.history, policy), [current.history, policy]);

  // Counts are session-only, scoped like adaptive navigation. Background
  // exact count-only reads and verified route projections share this registry.
  const [metrics, setMetrics] = useState({scope, entries: {}});
  if (metrics.scope !== scope) setMetrics({scope, entries: {}});
  const publishNavigationCount = useCallback((path, value, observedAt = Date.now()) => {
    if (!scope || !policy.allowedPaths.includes(path)) return;
    const count = exactRowCount(value);
    setMetrics(previous => {
      if (previous.scope !== scope || previous.entries[path]?.observedAt > observedAt) return previous;
      if (count === null && !previous.entries[path]) return previous;
      if (count !== null && previous.entries[path]?.value === count && observedAt - previous.entries[path].observedAt < 1000) return previous;
      if (count === null) {
        const entries = {...previous.entries};
        delete entries[path];
        return {scope, entries};
      }
      return {scope, entries:{...previous.entries, [path]:{value: count, observedAt}}};
    });
  }, [scope, policy]);
  const value = {
    navigationCounts: metrics.scope === scope && scope ? metrics.entries : {},
    publishNavigationCount,
    adaptiveNavigation,
    adaptiveScope: scope,
    recordAuthorizedVisit,
    resetAdaptiveNavigation: scope ? resetAdaptiveNavigation : null,
    ...viewport,
    sidebarOpen,
    setSidebarOpen,
    currentPage,
    setCurrentPage,
  };

  return (
    <NavigationContext.Provider value={value}>
      <NavigationMetricsContext.Provider value={{publishNavigationCount, adaptiveScope: scope}}>{children}</NavigationMetricsContext.Provider>
    </NavigationContext.Provider>
  );
};
