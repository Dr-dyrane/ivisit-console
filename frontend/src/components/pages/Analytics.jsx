import React from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { getOperationalReadScope } from '../../utils/operationalReadScope';
import { AnalyticsPageView } from './analytics/AnalyticsPageView';
import { useAnalyticsPageChrome } from './analytics/useAnalyticsPageChrome';
import { useAnalyticsPageController } from './analytics/useAnalyticsPageController';

export const Analytics = () => {
  const { user, profile } = useAuth();
  return <AnalyticsScoped key={getOperationalReadScope(user, profile)} />;
};

const AnalyticsScoped = () => {
  const controller = useAnalyticsPageController();
  useAnalyticsPageChrome(controller);

  return <AnalyticsPageView controller={controller} />;
};

export default Analytics;
