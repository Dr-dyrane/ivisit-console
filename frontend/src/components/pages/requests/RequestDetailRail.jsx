import React from 'react';
import { Info } from 'lucide-react';
import { DetailRailShell } from '../../console/WorkspaceStage';
import { Shimmer } from '../../console/primitives';
import { MobileEmergencyDetailSheet } from '../../mobile/requests/MobileEmergencyDetailSheet';

// The record workbench is the same progressive disclosure as mobile, embedded
// into the desktop rail. Its header, commands, scoped receipts and Details
// back-navigation stay within the selected record instead of opening a modal.
export const RequestDetailRail = ({
  controller,
  currentUser,
  loading,
  hasFilter = false,
  onView,
  onDelete,
  onDispatch,
  onComplete,
  onProcessCash,
  onRefresh,
  onClose,
  initialFocusedDetails,
  entryKey,
}) => {
  const request = controller.activeRequest;
  return (
    <DetailRailShell canvas>
      {request ? (
        <div data-desktop-request-workflow data-request-record={request.id} className="flex h-full min-h-0 min-w-0 flex-col">
          <MobileEmergencyDetailSheet
            key={entryKey}
            onClose={onClose}
            collapse
            collapseAsClose
            initialFocusedDetails={initialFocusedDetails}
            embedded
            controller={controller}
            canManageRequests={currentUser.canOperateDispatch()}
            canOpenFinance={currentUser.isAdmin() || currentUser.isOrgAdmin()}
            canCompleteRequest={currentUser.canCompleteRequest}
            onView={onView}
            onDispatch={onDispatch}
            onComplete={onComplete}
            onProcessCash={onProcessCash}
            onCancel={onDelete}
            onRefresh={onRefresh}
          />
        </div>
      ) : loading ? (
        <div className="space-y-4 p-4" role="status" aria-label="Loading request details">
          <Shimmer className="mx-auto h-12 w-44 rounded-pill"/>
          <Shimmer className="mx-auto h-24 w-24 rounded-pill"/>
          <Shimmer className="mx-auto h-6 w-36 rounded-pill"/>
          <Shimmer className="h-28 w-full rounded-card"/>
        </div>
      ) : (
        <div className="flex min-h-[360px] flex-col items-center justify-center text-center">
          <Info className="mb-4 h-10 w-10 text-muted-foreground/60" aria-hidden="true"/>
          <h2 className="text-xl font-semibold">No request selected</h2>
          <p className="mt-2 max-w-[260px] text-sm text-muted-foreground">
            {hasFilter ? 'Requests that match your filters will appear here.' : 'Select a request to see its details here.'}
          </p>
        </div>
      )}
    </DetailRailShell>
  );
};
