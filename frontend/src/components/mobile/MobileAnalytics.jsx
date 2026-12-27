import React from 'react';
import { PullToRefresh } from './PullToRefresh';
import { MobilePageShell } from './MobilePageShell';
// grammar:hero=shared AnalyticsExperience renders the canonical signal eyebrow and immersive request trend
import { AnalyticsExperience } from '../pages/analytics/AnalyticsExperience';

export const MobileAnalytics = props => (
  <PullToRefresh onRefresh={props.onRefresh}>
    <MobilePageShell animatePageLoad={false} contentClassName="text-foreground">
      <AnalyticsExperience {...props}/>
    </MobilePageShell>
  </PullToRefresh>
);
