import React from 'react';
import { SEOHead } from '../../common/SEOHead';
import { MobileToday } from '../../mobile/MobileToday';

// Desktop adapts the same Today surface rather than rebuilding its facts/actions.
export const TodayDesktopView = (props) => (
  <section data-desktop-today className="relative min-w-0">
    <SEOHead title="Today" description="Role-scoped home for iVisit Console." />
    <MobileToday {...props} desktop />
  </section>
);
