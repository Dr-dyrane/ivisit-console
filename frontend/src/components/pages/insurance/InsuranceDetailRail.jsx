import React from 'react';
import { Shield } from 'lucide-react';
import { InsuranceRecordWorkflow } from '../../modals/InsuranceModal';
import { DetailRailShell } from '../../console/WorkspaceStage';
import { Shimmer } from '../../console/primitives';

export const InsuranceDetailRail = ({ policy, denied, loading, hasFilter, onView, embedded = false }) => {
  if (loading && !policy) {
    return (
      <DetailRailShell embedded={embedded}>
        <Shimmer className="h-32 rounded-modal" />
        <div className="mt-4 space-y-2">
          {[0, 1, 2, 3].map((index) => (
            <Shimmer key={index} className="h-[52px] rounded-inner" />
          ))}
        </div>
      </DetailRailShell>
    );
  }

  if (denied) {
    return (
      <DetailRailShell embedded={embedded}>
        <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
          <Shield className="mb-4 h-10 w-10 text-muted-foreground/60" />
          <h2 className="text-xl font-semibold">Insurance access unavailable</h2>
          <p className="mt-2 max-w-[260px] text-sm text-muted-foreground">
            This account does not have access to policy records.
          </p>
        </div>
      </DetailRailShell>
    );
  }

  if (!policy) {
    return (
      <DetailRailShell embedded={embedded}>
        <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
          <Shield className="mb-4 h-10 w-10 text-muted-foreground/60" />
          <h2 className="text-xl font-semibold">No policy selected</h2>
          <p className="mt-2 max-w-[260px] text-sm text-muted-foreground">
            {hasFilter
              ? 'Policies matching the current filters will appear here.'
              : 'Select a policy to view its details.'}
          </p>
        </div>
      </DetailRailShell>
    );
  }

  return <DetailRailShell embedded={embedded}>
    <InsuranceRecordWorkflow key={policy.id} policy={policy}/>
  </DetailRailShell>;
};
