import React from 'react';
import { Newspaper } from 'lucide-react';
import { DetailRailShell } from '../../console/WorkspaceStage';
import { Shimmer } from '../../console/primitives';
import { HealthNewsRecordWorkflow } from '../../modals/HealthNewsModal';

export const HealthNewsDetailRail = ({
  news,
  loading,
  hasFilter,
  onView,
  activeActionFeedback,
  relatedEntries = [],
  embedded = false,
}) => {
  if (loading && !news) {
    return (
      <DetailRailShell embedded={embedded}>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="space-y-3">
            <Shimmer className="h-6 w-36 rounded-inner" />
            <Shimmer className="h-6 w-24 rounded-pill" />
          </div>
          <Shimmer className="h-9 w-9 rounded-pill" />
        </div>
        <div className="mb-5 space-y-2">
          <Shimmer className="h-5 w-2/3 rounded-inner" />
          <Shimmer className="h-4 w-1/2 rounded-inner" />
        </div>
        <div className="space-y-2">
          {[0, 1, 2, 3].map((index) => (
            <Shimmer key={index} className="h-[52px] w-full rounded-inner" />
          ))}
        </div>
      </DetailRailShell>
    );
  }

  if (!news) {
    return (
      <DetailRailShell embedded={embedded}>
        <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
          <Newspaper className="mb-4 h-10 w-10 text-muted-foreground/60" />
          <h2 className="text-xl font-semibold">No article selected</h2>
          <p className="mt-2 max-w-[260px] text-sm text-muted-foreground">
            {hasFilter ? 'Articles that match your filters will appear here.' : 'Select an article to see its details here.'}
          </p>
        </div>
      </DetailRailShell>
    );
  }

  return <DetailRailShell embedded={embedded}>
    <HealthNewsRecordWorkflow key={news.id} news={news} relatedEntries={relatedEntries}/>
  </DetailRailShell>;
};
