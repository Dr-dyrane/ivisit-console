import { useCallback, useMemo, useState } from 'react';
import { toast } from 'sonner';
import { useEmergencyMutations } from '../../../hooks/useEmergencyMutations';
import { useRowSelection } from '../../../hooks/useRowSelection';
import { createNotification, NotificationActions, NotificationTypes } from '../../../services/notificationService';
import {
  cancelEmergencyRequest,
  EMERGENCY_PAYMENT_RETRY_UNAVAILABLE_REASON,
} from '../../../services/emergencyService';
import { completeEmergency, dispatchEmergency } from '../../../services/emergencyResponseService';
import { isCashPaymentMethod } from '../../../utils/emergencyRequestMapper';
import {
  buildEmergencyLifecyclePresentation,
  canActorCompleteEmergency,
} from './emergencyLifecyclePresentation';

const DEFAULT_CONFIRMATION_MODAL = {
  isOpen: false,
  title: '',
  description: '',
  onConfirm: null,
  variant: 'destructive',
  confirmLabel: 'Cancel',
};

const DEFAULT_COMPLETE_MODAL = { open: false, request: null };

export const useEmergencyRequestCommands = ({
  requests,
  queryFilter,
  fetchRequests,
  isProvider,
  canOperateDispatch,
  user,
}) => {
  const [confirmationModal, setConfirmationModal] = useState(DEFAULT_CONFIRMATION_MODAL);
  const [completeModal, setCompleteModal] = useState(DEFAULT_COMPLETE_MODAL);
  const dispatchMutation = useEmergencyMutations({
    mutationFn: ({ id, request }) => dispatchEmergency(id, request),
    filter: queryFilter,
  });
  const completeMutation = useEmergencyMutations({
    mutationFn: ({ id, request }) => completeEmergency(id, request),
    filter: queryFilter,
  });
  const cancelMutation = useEmergencyMutations({
    mutationFn: ({ id, reason }) => cancelEmergencyRequest(id, reason),
    filter: queryFilter,
  });
  const dispatchMutateAsync = dispatchMutation.mutateAsync;
  const completeMutateAsync = completeMutation.mutateAsync;
  const cancelMutateAsync = cancelMutation.mutateAsync;

  const getEmergencyLabel = useCallback((request) => (
    request?.display_id || request?.hospital_name || request?.service_type || 'selected request'
  ), []);

  const getLifecyclePresentation = useCallback((request, receivers = {}) => {
    const canManage = Boolean(canOperateDispatch?.());
    const canComplete = canActorCompleteEmergency(request, {
      canManage,
      isProvider: Boolean(isProvider?.()),
      userId: user?.id,
    });
    return buildEmergencyLifecyclePresentation(request, {
      canManage,
      canComplete,
      receivers,
    });
  }, [canOperateDispatch, isProvider, user?.id]);

  const canCancelRequest = useCallback((request) => (
    getLifecyclePresentation(request, { cancel: true }).actionState.canCancel
  ), [getLifecyclePresentation]);

  const executeCancel = useCallback(async (request, { inlineFeedback=false }={}) => {
    if (!canCancelRequest(request)) {
      await fetchRequests();
      return {success:false,message:'This request is already closed.'};
    }
    try {
      await cancelMutateAsync({id:request.id,reason:'cancelled_from_console'});
    } catch(error) {
      if(!inlineFeedback) toast.error(error.message || 'Failed to cancel request');
      return {success:false,message:error.message || 'Failed to cancel request'};
    }
    try {
      await createNotification(NotificationTypes.EMERGENCY,NotificationActions.CANCELLED,request.id,{message:'Request has been cancelled'});
    } catch(notifyError) {
      console.warn('Cancel succeeded but notification failed:',notifyError);
    }
    if(!inlineFeedback) toast.success('Request cancelled');
    return {success:true};
  },[canCancelRequest,cancelMutateAsync,fetchRequests]);

  const handleDelete = useCallback(async (request, { onInlineConfirm }={}) => {
    if (!canCancelRequest(request)) {
      toast.info('This request is already closed.');
      await fetchRequests();
      return;
    }
    setConfirmationModal({
      isOpen:true,
      title:'Cancel request',
      description:`Cancel ${getEmergencyLabel(request)}? This cannot be undone.`,
      onConfirm:async()=>{
        if(onInlineConfirm) {
          setConfirmationModal(previous=>({...previous,isOpen:false}));
          await onInlineConfirm(executeCancel);
          return;
        }
        const result=await executeCancel(request);
        if(result.success)setConfirmationModal(previous=>({...previous,isOpen:false}));
      },
      variant:'destructive',
      confirmLabel:'Cancel request',
    });
  },[canCancelRequest,executeCancel,fetchRequests,getEmergencyLabel]);

  const {
    selectedIds,
    handleSelectClick,
    handleToggleSelect,
    handleSelectAll,
    clearSelection,
  } = useRowSelection(requests);

  const executeBulkCancel = useCallback(async () => {
    setConfirmationModal((previous) => ({ ...previous, isOpen: false }));
    const targets = requests.filter(
      (row) => selectedIds.includes(row.id) && canCancelRequest(row)
    );
    if (targets.length === 0) {
      clearSelection();
      return;
    }

    toast.loading(`Cancelling ${targets.length} request${targets.length === 1 ? '' : 's'}...`, { id: 'bulk-cancel' });
    let failed = 0;
    for (const request of targets) {
      try {
        await cancelMutateAsync({ id: request.id, reason: 'cancelled_from_console' });
        try {
          await createNotification(
            NotificationTypes.EMERGENCY,
            NotificationActions.CANCELLED,
            request.id,
            { message: 'Request has been cancelled' }
          );
        } catch (notifyError) {
          console.warn('Cancel succeeded but notification failed:', notifyError);
        }
      } catch (error) {
        console.error('Bulk cancel failed for request:', request.id, error);
        failed += 1;
      }
    }

    clearSelection();
    if (failed > 0) {
      toast.error(`${failed} cancel${failed === 1 ? '' : 's'} failed`, { id: 'bulk-cancel' });
    } else {
      toast.success(`${targets.length} request${targets.length === 1 ? '' : 's'} cancelled`, { id: 'bulk-cancel' });
    }
  }, [canCancelRequest, cancelMutateAsync, clearSelection, requests, selectedIds]);

  const cancellableSelectedCount = useMemo(
    () => requests.filter((row) => selectedIds.includes(row.id) && canCancelRequest(row)).length,
    [canCancelRequest, requests, selectedIds]
  );

  const handleBulkCancel = useCallback(() => {
    if (cancellableSelectedCount === 0) return;
    setConfirmationModal({
      isOpen: true,
      title: 'Cancel requests',
      description: `Cancel ${cancellableSelectedCount} cancellable request${cancellableSelectedCount === 1 ? '' : 's'}? Completed and cancelled ones are skipped. This cannot be undone.`,
      onConfirm: executeBulkCancel,
      variant: 'destructive',
      confirmLabel: 'Cancel requests',
    });
  }, [cancellableSelectedCount, executeBulkCancel]);

  const handleDispatch = useCallback(async (request, { inlineFeedback = false } = {}) => {
    const lifecycle = getLifecyclePresentation(request, { dispatch: true });
    const actionState = lifecycle.actionState;
    if (!actionState.canDispatch) {
      const message = 'This request is no longer ready for this action.';
      if (!inlineFeedback) toast.info(message);
      await fetchRequests();
      return { success: false, message };
    }

    try {
      const isBedRequest = lifecycle.service.isBed;
      if (!inlineFeedback) toast.loading(isBedRequest ? 'Accepting bed request...' : 'Sending responder offer...', { id: 'dispatch' });
      const result = await dispatchMutateAsync({ id: request.id, request });
      if (!inlineFeedback && result.outcome === 'bed_accepted') {
        toast.success('Bed request accepted', { id: 'dispatch' });
      } else if (!inlineFeedback) {
        toast.success('Responder offer sent', { id: 'dispatch' });
        toast.info('Awaiting responder acceptance', { duration: 3000 });
      }
      return result;
    } catch (error) {
      console.error('Dispatch failed:', error);
      const message = String(error?.message || '');
      if (
        message.toLowerCase().includes('terminal emergency request') ||
        message.toLowerCase().includes('cannot dispatch before cash approval')
      ) {
        if (!inlineFeedback) toast.info(message || 'Request state changed. Refreshing list.', { id: 'dispatch' });
        await fetchRequests();
        return { success: false, message };
      }
      if (!inlineFeedback) toast.error(message || 'Failed to dispatch request', { id: 'dispatch' });
      return { success: false, message: message || 'Failed to dispatch request' };
    }
  }, [dispatchMutateAsync, fetchRequests, getLifecyclePresentation]);

  const canCurrentActorCompleteRequest = useCallback((request) => {
    const lifecycle = getLifecyclePresentation(request, { complete: true });
    return lifecycle.actionState.canComplete;
  }, [getLifecyclePresentation]);

  const handleComplete = useCallback((request, {onInlineConfirm}={}) => {
    if (!canCurrentActorCompleteRequest(request)) {
      toast.info('Only the assigned responder can complete this request.');
      return;
    }
    setCompleteModal({ open: true, request, onInlineConfirm });
  }, [canCurrentActorCompleteRequest]);

  const executeComplete = useCallback(async (request, {inlineFeedback=false}={}) => {
    setCompleteModal(DEFAULT_COMPLETE_MODAL);
    if (!canCurrentActorCompleteRequest(request)) {
      if(!inlineFeedback) toast.info('Only the assigned responder can complete this request.');
      return {success:false,message:'Only the assigned responder can complete this request.'};
    }
    try {
      await completeMutateAsync({ id: request.id, request });
      if (!inlineFeedback && isCashPaymentMethod(request.payment_method) && request.payment_status !== 'completed') {
        toast.warning('Cash follow-up needed', {
          description: 'Completion was saved. Cash settlement is handled in Finance.',
        });
      } else if(!inlineFeedback) {
        toast.success('Request completed');
      }
      return {success:true};
    } catch (error) {
      console.error('Complete failed:', error);
      if(!inlineFeedback) toast.error(error?.message || 'Failed to complete request');
      return {success:false,message:error?.message || 'Failed to complete request'};
    }
  }, [canCurrentActorCompleteRequest, completeMutateAsync]);

  const handleProcessCash = useCallback(() => {
    toast.info('Cash settlement is not ready here yet', {
      description: 'Open Finance to manage this payment.',
    });
  }, []);

  const handleRetryPaymentUnavailable = useCallback(() => {
    toast.info('Payment retry unavailable', {
      description: EMERGENCY_PAYMENT_RETRY_UNAVAILABLE_REASON,
    });
    return false;
  }, []);

  return {
    handleDelete,
    handleDispatch,
    handleComplete,
    handleProcessCash,
    handleRetryPaymentUnavailable,
    dispatchPending: dispatchMutation.isPending,
    completePending: completeMutation.isPending,
    cancelPending: cancelMutation.isPending,
    selectedIds,
    handleSelectClick,
    handleToggleSelect,
    handleSelectAll,
    clearSelection,
    handleBulkCancel,
    cancellableSelectedCount,
    confirmationModal,
    closeConfirmationModal: () => setConfirmationModal((previous) => ({ ...previous, isOpen: false })),
    completeModal,
    closeCompleteModal: () => setCompleteModal(DEFAULT_COMPLETE_MODAL),
    executeComplete,
  };
};
