import React from 'react';
import { Users } from 'lucide-react';
import { DetailRailShell } from '../../console/WorkspaceStage';
import { Shimmer } from '../../console/primitives';
import { UserRecordWorkflow } from '../../modals/UserModal';

export const UsersDetailRail = ({ user, loading, hasFilter, canManage, onSave, onDeparted, embedded = false }) => {
  if (loading) {
    return (
      <DetailRailShell embedded={embedded}>
        <div className="mb-5 flex items-start justify-between gap-4">
          <div className="space-y-3">
            <Shimmer className="h-6 w-36 rounded-inner" />
            <Shimmer className="h-6 w-24 rounded-pill" />
          </div>
          <Shimmer className="h-9 w-9 rounded-pill" />
        </div>
        <div className="mb-5 flex items-center gap-4">
          <Shimmer className="h-14 w-14 shrink-0 rounded-pill" />
          <div className="min-w-0 flex-1 space-y-2">
            <Shimmer className="h-5 w-2/3 rounded-inner" />
            <Shimmer className="h-4 w-1/2 rounded-inner" />
          </div>
        </div>
        <div className="space-y-2">
          {[0, 1, 2, 3].map((index) => (
            <Shimmer key={index} className="h-[52px] w-full rounded-inner" />
          ))}
        </div>
      </DetailRailShell>
    );
  }

  if (!user) {
    return (
      <DetailRailShell embedded={embedded}>
        <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
          <Users className="mb-4 h-10 w-10 text-muted-foreground/60" />
          <h2 className="text-xl font-semibold">No user selected</h2>
          <p className="mt-2 max-w-[260px] text-sm text-muted-foreground">
            {hasFilter ? 'Users that match your filters will appear here.' : 'Select a user to see their details here.'}
          </p>
        </div>
      </DetailRailShell>
    );
  }

  return (
    <DetailRailShell embedded={embedded}>
      <UserRecordWorkflow key={user.id} user={user} mode="view" embedded onDeparted={onDeparted} onSave={canManage&&onSave?data=>onSave(user.id,data):undefined}/>
    </DetailRailShell>
  );
};
