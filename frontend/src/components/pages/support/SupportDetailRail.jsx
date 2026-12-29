import React from 'react';
import { Headphones } from 'lucide-react';
import { DetailRailShell } from '../../console/WorkspaceStage';
import { Shimmer } from '../../console/primitives';
import { SupportRequestOverview } from './SupportRequestOverview';

export const SupportDetailRail = ({
  ticket,
  loading,
  canManage,
  canAssign,
  assignPending,
  deletePending,
  onView,
  onDelete,
  onAssign,
  faqs = [],
  embedded = false,
}) => {
  if (loading && !ticket) {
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
          {[0, 1, 2, 3].map((index) => (<Shimmer key={index} className="h-[52px] w-full rounded-inner" />))}
        </div>
      </DetailRailShell>
    );
  }

  if (!ticket) {
    return (
      <DetailRailShell embedded={embedded}>
        <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
          <Headphones className="mb-4 h-10 w-10 text-muted-foreground/60" />
          <h2 className="text-xl font-semibold">Select a support request</h2>
        </div>
      </DetailRailShell>
    );
  }

  return (
    <DetailRailShell embedded={embedded}>
        <SupportRequestOverview key={ticket.id} record={ticket} canAssign={canAssign}
          canManage={canManage} assignPending={assignPending} deletePending={deletePending}
          onDetails={()=>onView(ticket,'details')} onAssign={onAssign?()=>onView(ticket,'assign'):undefined}
          onDelete={onDelete?()=>onDelete(ticket):undefined} faqs={faqs}/>
    </DetailRailShell>
  );
};
