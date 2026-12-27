import React from 'react';
import { TabletPageShell } from './TabletPageShell';
import { AnalyticsExperience } from '../pages/analytics/AnalyticsExperience';

export const TabletAnalytics = props => (
  <TabletPageShell mode="full">
    <div className="h-full min-h-0 overflow-y-auto overscroll-contain no-scrollbar">
      <AnalyticsExperience {...props} presentation="adaptive"/>
    </div>
  </TabletPageShell>
);
