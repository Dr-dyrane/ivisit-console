import { useEffect, useRef } from 'react';
import { useNavigationMetrics } from '../contexts/NavigationMetricsContext';

// Only route-owned exact/unfiltered data may enter this registry. A principal
// switch must not publish a prior principal's retained projection.
export const usePublishNavigationCount = (path, value, ready) => {
  const { publishNavigationCount, adaptiveScope } = useNavigationMetrics();
  const last = useRef({scope: adaptiveScope, value, blocked: false});
  useEffect(() => {
    const previous = last.current;
    const changedScope = previous.scope !== adaptiveScope;
    const blocked = (changedScope || previous.blocked) && ready && value === previous.value;
    last.current = {scope: adaptiveScope, value, blocked};
    if (ready && !blocked) publishNavigationCount?.(path, value);
  }, [path, value, ready, publishNavigationCount, adaptiveScope]);
};
