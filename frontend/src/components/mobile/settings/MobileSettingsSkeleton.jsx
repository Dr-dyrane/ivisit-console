import React from 'react';

import { GROUP_PANEL_FLAT, GROUP_PANEL_PAGE_CANVAS } from '../canon/GroupedList';

export const MobileSettingsSkeleton = () => (
  <div className="space-y-5" aria-hidden="true">
    <section className="px-4">
      <div className="surface-card rounded-card p-4">
        <div className="flex items-center gap-3">
          <span className="h-16 w-16 shrink-0 rounded-icon bg-muted/25 shimmer" />
          <div className="min-w-0 flex-1 space-y-2">
            <span className="block h-5 w-3/5 rounded-pill bg-muted/25 shimmer" />
            <span className="block h-6 w-24 rounded-pill bg-muted/20 shimmer" />
          </div>
        </div>
      </div>
    </section>

    <div className="px-4"><MobileSettingsGroupsSkeleton surface="page" /></div>
  </div>
);

export const MobileSettingsGroupsSkeleton = ({ surface = "grouped" }) => (
  <div className="space-y-5" aria-hidden="true">
    {[1, 1, 1, 1, 2].map((rows, sectionIndex) => (
      <section key={sectionIndex} className="">
        {(sectionIndex === 1 || sectionIndex === 4) && <span className="mb-2 block h-3 w-20 rounded-pill bg-muted/20 shimmer" />}
        <div className={surface==="page"?GROUP_PANEL_PAGE_CANVAS:GROUP_PANEL_FLAT}>
          {Array.from({ length: rows }).map((_, rowIndex) => (
            <React.Fragment key={rowIndex}>
              <div className="flex min-h-[64px] items-center gap-3 px-2 py-3">
                <span className="h-9 w-9 shrink-0 rounded-icon bg-muted/25 shimmer" />
                <div className="min-w-0 flex-1 space-y-2">
                  <span className="block h-4 w-2/5 rounded-pill bg-muted/25 shimmer" />
                </div>
                <span className="h-4 w-4 shrink-0 rounded-icon bg-muted/20 shimmer" />
              </div>

            </React.Fragment>
          ))}
        </div>
      </section>
    ))}
  </div>
);
