import React, { createContext, useCallback, useContext, useEffect, useMemo } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { useLayout } from '../../contexts/LayoutContext';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import { ConsoleCopilotOrchestrator } from './components/ConsoleCopilotOrchestrator';
import { useConsoleCopilotController } from './hooks/useConsoleCopilotController';
import { canReachRoute } from '../../config/mobileRouteActions';
import { canOpenFinalDomainRequest } from './finalDomainRequests';
import { executeCopilotCommand } from './services/consoleCopilotExecutionService';

const UNAVAILABLE_COPILOT = Object.freeze({
  available: false,
  phase: 'idle',
  isOpen: false,
  isPreparing: false,
  proposal: null,
  error: null,
  pendingAction: null,
  isExecuting: false,
  executionError: null,
  retryCopilot: () => null,
  openCopilot: async () => null,
  closeCopilot: () => {},
  prepareCopilotAction: () => {},
  cancelCopilotAction: () => {},
  confirmCopilotAction: async () => null,
});

const ConsoleCopilotContext = createContext(UNAVAILABLE_COPILOT);

export const ConsoleCopilotProvider = ({ children }) => {
  const navigate = useNavigate();
  const {profile,orgId,can}=useAuth();
  const principalKey=JSON.stringify([profile?.id,profile?.role,profile?.organization_id||orgId,[...(profile?.hospital_ids||[])].sort(),[...(profile?.organization_scope?.facilityIds||[])].sort()]);
  const runCommand = useCallback(async (command, metadata) => {
    const receipt = await executeCopilotCommand(command, {
      ...metadata,
      navigate,
    });
    return receipt;
  }, [navigate]);
  const controller = useConsoleCopilotController({ executeCommand: runCommand });
  const {
    close,
    error,
    isOpen,
    isPreparing,
    isExecuting,
    open,
    phase,
    proposal,
    pendingAction,
    executionError,
    selectAction,
    cancelAction,
    confirmAction,
    retry,
  } = controller;
  const { isDesktop } = useBreakpoint();
  const { isContextPanelOpen, closeContextPanel } = useLayout();
  const location = useLocation();

  const openCopilot = useCallback((request) => {
    if (!canOpenFinalDomainRequest({request,pathname:location.pathname,profile,canReach:(p,path)=>canReachRoute(p,path,can)})) return null;
    closeContextPanel();
    return open(request);
  }, [closeContextPanel, open, location.pathname, profile, can]);

  useEffect(() => {
    if (isContextPanelOpen && isOpen) close();
  }, [close, isContextPanelOpen, isOpen]);

  useEffect(() => {
    close();
  }, [close, location.hash, location.pathname, location.search, principalKey]);

  const value = useMemo(() => ({
    available: true,
    phase,
    isOpen,
    isPreparing,
    proposal,
    error,
    pendingAction,
    isExecuting,
    executionError,
    retryCopilot: retry,
    openCopilot,
    closeCopilot: close,
    prepareCopilotAction: selectAction,
    cancelCopilotAction: cancelAction,
    confirmCopilotAction: confirmAction,
  }), [
    cancelAction,
    close,
    confirmAction,
    error,
    executionError,
    isExecuting,
    isOpen,
    isPreparing,
    openCopilot,
    pendingAction,
    phase,
    selectAction,
    proposal,
    retry,
  ]);

  return (
    <ConsoleCopilotContext.Provider value={value}>
      {children}
      {!isDesktop && <ConsoleCopilotOrchestrator controller={controller} />}
    </ConsoleCopilotContext.Provider>
  );
};

export const useConsoleCopilot = () => {
  return useContext(ConsoleCopilotContext);
};
