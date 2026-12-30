import React, { useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { MobileEmergencyDetailSheet } from '../mobile/requests/MobileEmergencyDetailSheet';
import { RequestConfirmationSheet } from '../mobile/requests/RequestConfirmationSheet';
import { useSelectedEmergencyDetail } from '../mobile/requests/useSelectedEmergencyDetail';
import { useEmergencyRequestCommands } from '../pages/requests/useEmergencyRequestCommands';
import { canActorCompleteEmergency } from '../pages/requests/emergencyLifecyclePresentation';

const emptyRequests = [];
const noop = () => {};
const refreshNothing = async () => {};

function ScopedMapRequest({ requestId, refresh, auth, onPendingChange }) {
  const detail = useSelectedEmergencyDetail(requestId, null, { requireFreshScope: true });
  const { canOperateDispatch, isAdmin, isOrgAdmin, isProvider, user } = auth;
  const commands = useEmergencyRequestCommands({
    requests: emptyRequests,
    fetchRequests: refresh || refreshNothing,
    canOperateDispatch,
    isProvider,
    user,
  });
  const pending = detail.inlineDispatch?.phase === 'pending';
  useEffect(() => {
    onPendingChange?.(pending);
    return () => { onPendingChange?.(false); };
  }, [onPendingChange, pending]);
  if (!detail.authorized || !detail.activeRequest) {
    return <p className="px-4 py-8 text-center text-sm text-muted-foreground" role="status">
      {detail.activeRequestQuery.error || detail.authorized ? 'Request unavailable in your current scope.' : 'Loading request…'}
    </p>;
  }
  const canManage = Boolean(canOperateDispatch?.());
  const { confirmationModal: cancel, completeModal: complete } = commands;
  return <div data-map-canonical-request={requestId}>
    <MobileEmergencyDetailSheet
      hostScroll
      controller={{ ...detail, setActiveRequestId: noop }}
      canManageRequests={canManage}
      canOpenFinance={Boolean(isAdmin?.() || isOrgAdmin?.())}
      canCompleteRequest={request => canActorCompleteEmergency(request, { canManage, isProvider: Boolean(isProvider?.()), userId: user?.id })}
      onDispatch={commands.handleDispatch}
      onComplete={commands.handleComplete}
      onProcessCash={commands.handleProcessCash}
      onCancel={commands.handleDelete}
      onRefresh={refresh}
    />
    <RequestConfirmationSheet isOpen={cancel.isOpen} onClose={commands.closeConfirmationModal}
      onConfirm={cancel.onConfirm} title={cancel.title} description={cancel.description}
      variant={cancel.variant} confirmLabel={cancel.confirmLabel} isLoading={commands.cancelPending}/>
    <RequestConfirmationSheet isOpen={complete.open} onClose={commands.closeCompleteModal}
      onConfirm={() => {
        if (complete.onInlineConfirm) {
          commands.closeCompleteModal();
          return complete.onInlineConfirm(commands.executeComplete);
        }
        return commands.executeComplete(complete.request);
      }}
      title="Mark request complete" description="Mark this request complete and free assigned resources?"
      variant="default" confirmLabel="Mark complete" />
  </div>;
}

export function MapSelectedRequest({ requestId, refresh, onPendingChange }) {
  const auth = useAuth();
  if (!requestId || auth.loading || !auth.user?.id || !auth.profile?.role) return null;
  return <ScopedMapRequest key={JSON.stringify([auth.user.id, auth.profile.role, auth.profile.organization_id, requestId])}
    requestId={requestId} refresh={refresh} auth={auth} onPendingChange={onPendingChange} />;
}
