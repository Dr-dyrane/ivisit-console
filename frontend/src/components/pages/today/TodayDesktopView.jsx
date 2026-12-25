import React from 'react';
import { SEOHead } from '../../common/SEOHead';
import { ConsoleModuleRail } from '../../common/ConsoleModuleRail';
import { MobileToday } from '../../mobile/MobileToday';

// Desktop adapts the same Today surface rather than rebuilding its facts/actions.
export const TodayDesktopView = ({visibleModuleRail, ...props}) => (
  <section data-desktop-today className="relative min-w-0">
    <SEOHead title="Today" description="Role-scoped home for iVisit Console." />
    <ConsoleModuleRail items={visibleModuleRail} activePath="/" onNavigate={props.onAction} routingPath={props.routingPath}/>
    <div className="min-w-0 lg:pl-24 xl:pl-28">
      <MobileToday {...props} desktop />
    </div>
  </section>
);
