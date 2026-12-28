import React from 'react';
import { useBreakpoint } from '../../../hooks/useBreakpoint';
import { DesktopCopilotRail } from '../variants/DesktopCopilotRail';
import { MobileCopilotSheet } from '../variants/MobileCopilotSheet';

/**
 * Presentation-only responsive adapter. It owns no route data, writes, query
 * state, or navigation; callers provide the controller's ephemeral state.
 */
export const ConsoleCopilotOrchestrator = ({ controller, guide, onAsk, onNewChat }) => {
  const { isPhone, isTablet, isDesktop } = useBreakpoint();
  const sharedProps = {
    guide,
    onAsk,
    onNewChat,
    isOpen: controller.isOpen,
    onClose: controller.close,
    proposal: controller.proposal,
    isPreparing: controller.isPreparing,
    error: controller.error,
    onRetry: controller.retry,
    pendingAction: controller.pendingAction,
    isExecuting: controller.isExecuting,
    executionError: controller.executionError,
    onPrepareAction: controller.selectAction,
    onCancelAction: controller.cancelAction,
    onConfirmAction: controller.confirmAction,
  };

  if (isPhone || isTablet) return <MobileCopilotSheet {...sharedProps} />;
  if (isDesktop) return <DesktopCopilotRail {...sharedProps} />;
  return null;
};
