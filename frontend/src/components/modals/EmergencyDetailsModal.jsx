import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Avatar, AvatarFallback, AvatarImage } from '../ui/avatar';
import { ProfileIdentityHero } from '../ui/ProfileIdentityHero';
import { InfoDisclosure } from '../console/InfoDisclosure';
import { ModalShell } from '../ui/ModalShell';
import { MobileDetailSheet } from '../mobile/MobileDetailSheet';
import { WorkflowPrimary, WorkflowRow } from './hospital/HospitalWorkflowLayout';
import { requestIdentity } from '../../constants/recordIdentity';
import { WorkflowSheetHeader } from '../mobile/canon/WorkflowSheetNavigation';
import { useBreakpoint } from '../../hooks/useBreakpoint';
import {
  Siren,
  Activity,
  Navigation,
  AlertTriangle,
  Shield,
  Calendar,
  Heart,
  Zap,
  ChevronRight,
  Ambulance,
  Loader2
} from 'lucide-react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  approveCashPayment,
  approveCashAndFulfill,
  cashFulfillmentEnabled,
  declineCashPayment,
  getEmergencyDetailProjection,
  subscribeToEmergencyDetail,
} from '../../services/emergencyService';
import { canonicalizeEmergencyStatus } from '../../utils/emergencyStatus';
import { buildEmergencyRenderProjection } from '../../utils/emergencyRequestMapper';
import { canApplyEmergencyDetailProjection } from '../../utils/emergencyDetailRefresh';
import { fetchRequestVisitIdentity } from '../../utils/visitContextUtils';
import { buildEmergencyLifecyclePresentation } from '../pages/requests/emergencyLifecyclePresentation';
import { resolveVital } from '../../constants/vitalTracks';
import {
  CostBreakdownLines,
  EmergencyIdentitySections,
  PanelCard,
  SectionCard, RequestHistoryDates, AssignmentTimelineSection,
} from './EmergencyDetailsSections';
const formatRequestTitle = (value) => {
  const label = String(value || '').replace(/_/g, ' ').trim();
  if (!label) return 'Request details';
  return `${label.charAt(0).toUpperCase()}${label.slice(1)} request`;
};
export const EmergencyDetailsModal = ({ isOpen, onClose, request, onRetryPayment, onBack, inlineMode, onInlinePayment }) => {
  const navigate = useNavigate();
  const { isPhone } = useBreakpoint();
  const { canOperateDispatch, isAdmin, profile } = useAuth();
  const [detailRequest, setDetailRequest] = React.useState(request || null);
  const [visitOutcome, setVisitOutcome] = React.useState(null);
  const [loadingOutcome, setLoadingOutcome] = React.useState(false);
  const [paymentData, setPaymentData] = React.useState(null);
  const [paymentVisibilityState, setPaymentVisibilityState] = React.useState('not_created');
  const [visitVisibilityState, setVisitVisibilityState] = React.useState('not_expected_yet');
  const [detailLoading, setDetailLoading] = React.useState(false);
  const [isProcessingApproval, setIsProcessingApproval] = React.useState(false);
  const [isRetryingPayment, setIsRetryingPayment] = React.useState(false);
  const [identityContext, setIdentityContext] = React.useState(null);
  const requestId = request?.id || null;
  const refreshSequenceRef = React.useRef(0);
  const activeRequestIdRef = React.useRef(requestId);
  const latestRequestPropRef = React.useRef(request);
  const detailOpenRef = React.useRef(isOpen);
  React.useLayoutEffect(() => {
    if (
      latestRequestPropRef.current !== request ||
      activeRequestIdRef.current !== requestId ||
      detailOpenRef.current !== isOpen
    ) {
      refreshSequenceRef.current += 1;
    }
    latestRequestPropRef.current = request;
    activeRequestIdRef.current = requestId;
    detailOpenRef.current = isOpen;
  }, [isOpen, request, requestId]);
  const activeRequest = detailRequest?.id === requestId ? detailRequest : request;
  const resolvedIdentity = identityContext && identityContext.requestId === activeRequest?.id
    ? identityContext.identity
    : null;
  const renderProjection = React.useMemo(
    () => buildEmergencyRenderProjection(activeRequest, {
      latestPayment: paymentData,
      paymentVisibilityState,
      visitOutcome,
      visitVisibilityState,
      identityProjection: resolvedIdentity,
    }),
    [activeRequest, paymentData, paymentVisibilityState, resolvedIdentity, visitOutcome, visitVisibilityState]
  );
  const normalizedStatus = renderProjection.statusDisplay.status;
  const isApprovalPending = normalizedStatus === 'pending_approval';
  const isPaymentDeclined = normalizedStatus === 'payment_declined';
  const canRetryPayment = typeof onRetryPayment === 'function';
  const canReviewCash = canOperateDispatch() && (isAdmin() || (Boolean(profile?.organization_id) && paymentData?.organization_id === profile.organization_id));
  const isCashPayment = String(paymentData?.payment_method || activeRequest?.payment_method || "").toLowerCase() === "cash";
  const combinedCash = inlineMode === 'review' && onInlinePayment && cashFulfillmentEnabled;
  const cashApprovalLabel = combinedCash ? (activeRequest?.service_type === 'bed' ? 'Approve cash & accept bed' : 'Approve cash & dispatch') : 'Approve cash';
  const showCashApprovalCard = canOperateDispatch() && isCashPayment && isApprovalPending && (
    activeRequest?.status === 'pending_approval' ||
    activeRequest?.payment_status === 'pending' ||
    Boolean(paymentData)
  );

  const refreshProjection = React.useCallback(async () => {
    const sequence = ++refreshSequenceRef.current;
    const targetRequestId = requestId;
    if (!isOpen || !targetRequestId) return null;

    const isCurrentRefresh = () => canApplyEmergencyDetailProjection({
      sequence,
      latestSequence: refreshSequenceRef.current,
      requestId: targetRequestId,
      activeRequestId: activeRequestIdRef.current,
      isOpen: detailOpenRef.current,
    });

    setDetailLoading(true);
    setLoadingOutcome(true);
    try {
      const projection = await getEmergencyDetailProjection(targetRequestId);
      if (!isCurrentRefresh()) return null;
      if (!projection.request) {
        throw new Error('Request is no longer available in your current scope.');
      }
      setDetailRequest(projection.request);
      setPaymentData(projection.latestPayment || null);
      setPaymentVisibilityState(projection.paymentVisibilityState);
      setVisitOutcome(projection.visitOutcome || null);
      setVisitVisibilityState(projection.visitVisibilityState);
      return projection;
    } catch (error) {
      if (!isCurrentRefresh()) return null;
      console.error('Error loading emergency detail projection:', error);
      toast.error('Failed to load emergency detail');
      return null;
    } finally {
      if (isCurrentRefresh()) {
        setDetailLoading(false);
        setLoadingOutcome(false);
      }
    }
  }, [isOpen, requestId]);

  const handleApprove = async () => {
    if (!activeRequest || !isApprovalPending || !isCashPayment || !canReviewCash) return;
    if (!paymentData) {
      console.warn('[EmergencyDetailsModal] Cannot approve: payment record unavailable');
      toast.error('Payment details are unavailable. Refreshing the request.');
      await refreshProjection();
      return;
    }
    if (inlineMode === 'review' && onInlinePayment) {
      return onInlinePayment(combinedCash ? (activeRequest.service_type === 'bed' ? 'approve_accept' : 'approve_offer') : 'approve', () => combinedCash ? approveCashAndFulfill(paymentData.id, activeRequest.id) : approveCashPayment(paymentData.id, activeRequest.id));
    }
    setIsProcessingApproval(true);
    try {
      const approvalResult = await approveCashPayment(paymentData.id, activeRequest.id);
      await refreshProjection();
      toast.success(
        approvalResult?.ambulance_id || approvalResult?.responder_name
          ? 'Cash approved. A responder is assigned.'
          : activeRequest.service_type === 'bed' ? 'Cash approved. Ready to accept bed.' : 'Cash approved. Awaiting responder assignment.'
      );
      onClose(true); // Close and refresh
    } catch (e) {
      toast.error(e.message || 'Failed to approve payment');
    } finally {
      setIsProcessingApproval(false);
    }
  };

  const handleDecline = async () => {
    if (!activeRequest || !isApprovalPending || !isCashPayment || !canReviewCash) return;
    if (!paymentData) {
      console.warn('[EmergencyDetailsModal] Cannot decline: payment record unavailable');
      toast.error('Payment details are unavailable. Refreshing the request.');
      await refreshProjection();
      return;
    }
    if (inlineMode === 'review' && onInlinePayment) {
      return onInlinePayment('decline', () => declineCashPayment(paymentData.id, activeRequest.id));
    }
    setIsProcessingApproval(true);
    try {
      await declineCashPayment(paymentData.id, activeRequest.id);
      await refreshProjection();
      toast.success('Cash payment decline recorded.');
      onClose(true); // Close and refresh
    } catch (e) {
      toast.error(e.message || 'Failed to decline payment');
    } finally {
      setIsProcessingApproval(false);
    }
  };

  const handleRetry = async () => {
    if (!activeRequest || !canRetryPayment) return;
    setIsRetryingPayment(true);
    try {
      const ok = await onRetryPayment(activeRequest);
      if (ok) {
        await refreshProjection();
        onClose(true);
      }
    } finally {
      setIsRetryingPayment(false);
    }
  };

  React.useEffect(() => {
    setDetailRequest(request || null);
    setPaymentData(null);
    setPaymentVisibilityState('not_created');
    setVisitOutcome(null);
    setVisitVisibilityState('not_expected_yet');
    setIdentityContext(null);
  }, [request]);

  React.useEffect(() => {
    void refreshProjection();
  }, [refreshProjection]);

  React.useEffect(() => {
    if (inlineMode || !isOpen || !activeRequest?.id) return undefined;
    let active = true;

    fetchRequestVisitIdentity({ request: activeRequest, visit: visitOutcome })
      .then((context) => {
        if (!active) return;
        setIdentityContext({
          requestId: activeRequest.id,
          identity: context?.identity || null,
        });
      })
      .catch((error) => {
        if (!active) return;
        console.error('Error loading request identity context:', error);
        setIdentityContext(null);
      });

    return () => {
      active = false;
    };
  }, [activeRequest, isOpen, visitOutcome, inlineMode]);

  React.useEffect(() => {
    if (!isOpen || !requestId) return undefined;
    return subscribeToEmergencyDetail(requestId, () => {
      void refreshProjection();
    });
  }, [isOpen, requestId, refreshProjection]);

  if (!activeRequest) return null;

  // SCHEMA NOTE: emergency_requests has NO `priority` column (see types/database.ts Row).
  // The old priority colour/badge branches were dead code that always fell to the
  // defaults. The icon now wears the neutral default directly. Priority levels are
  // an ivisit-app schema decision, not a console patch.
  const getEmergencyIcon = (type) => {
    switch (type) {
      case 'cardiac': return <Heart className="w-5 h-5" />;
      case 'accident': return <AlertTriangle className="w-5 h-5" />;
      case 'respiratory': return <Activity className="w-5 h-5" />;
      case 'stroke': return <Zap className="w-5 h-5" />;
      case 'ambulance': return <Navigation className="w-5 h-5" />;
      case 'bed_booking': return <Calendar className="w-5 h-5" />;
      default: return <Siren className="w-5 h-5" />;
    }
  };

  const modalTitle = formatRequestTitle(activeRequest.service_type);
  const modalSubtitle = `Case ID: #${activeRequest.id?.slice(0, 8) || 'unknown'} / ${activeRequest.created_at ? format(new Date(activeRequest.created_at), 'MMM dd, HH:mm') : 'Recently'}`;
  const vital = resolveVital('emergency', activeRequest.status);
  const patient = renderProjection.patientDisplay;
  const requesterUsername = patient.username || 'Patient';
  const facilityName = renderProjection.facilityDisplay.name;

  const historySection = (
          <SectionCard title={inlineMode === "history" ? undefined : isPhone ? "Request history" : "Situation Report"} bodyClassName="space-y-4">
            {/* Reported facts are read-only, from the scoped patient snapshot. */}
            {!isPhone && <p className="text-[15px] leading-relaxed text-foreground/90">
              {renderProjection.reportedIncidentDisplay.description || "No reported description available."}
            </p>}

            {/* Clinical Outcome Bridge */}
            {loadingOutcome ? (
              <div className="flex items-center justify-center rounded-inner bg-foreground/[0.04] p-4 dark:bg-white/[0.05]">
                <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                <span className="ml-2 text-xs text-muted-foreground">Loading clinical outcome...</span>
              </div>
            ) : visitOutcome ? (
              <div className="space-y-3 rounded-inner bg-emerald-500/[0.07] p-4">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="bg-emerald-500/10 text-[10px] font-bold uppercase text-emerald-600 dark:text-emerald-300">Clinical Outcome</Badge>
                  <span className="text-xs text-muted-foreground">Recorded by {visitOutcome.doctor || 'Attending Physician'}</span>
                </div>
                <div className="space-y-2">
                  {visitOutcome.summary && (
                    <p className="text-sm font-medium text-foreground">&quot;{visitOutcome.summary}&quot;</p>
                  )}
                  {visitOutcome.prescriptions && (
                    <div className="flex flex-wrap gap-2">
                      {Array.isArray(visitOutcome.prescriptions) ? visitOutcome.prescriptions.map((p, i) => (
                        <Badge key={i} variant="secondary" className="bg-foreground/[0.06] text-[10px] uppercase tracking-tighter dark:bg-white/[0.08]">{p}</Badge>
                      )) : <Badge variant="secondary" className="bg-foreground/[0.06] text-[10px] uppercase tracking-tighter dark:bg-white/[0.08]">{visitOutcome.prescriptions}</Badge>}
                    </div>
                  )}
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-9 w-full justify-between rounded-button bg-muted/60 text-xs font-semibold hover:bg-muted"
                  onClick={() => {
                    // PULLBACK NOTE: Route to the mounted visits receiver from /emergencies.
                    // OLD: dispatch unmounted openVisitModal custom event.
                    // NEW: preserve visit identity through the existing VisitsPage route receiver.
                    navigate(`/visits?view=${visitOutcome.id}`);
                    onClose(false);
                  }}
                >
                  <span>View Full Clinical Record</span>
                  <ChevronRight className="h-3 w-3" />
                </Button>
              </div>
            ) : (normalizedStatus === 'completed' || normalizedStatus === 'cancelled') ? (
              <div className="space-y-2 rounded-inner bg-foreground/[0.04] p-4 dark:bg-white/[0.05]">
                <div className="flex items-center gap-2">
                  <Badge variant="secondary" className="bg-amber-500/10 text-[10px] font-bold uppercase text-amber-600 dark:text-amber-300">Clinical Record</Badge>
                  <span className="text-xs text-muted-foreground">No visit outcome recorded</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  {visitVisibilityState === 'missing_terminal'
                    ? 'This emergency is terminal, but no linked visit record was found.'
                    : 'This emergency was completed but no detailed clinical record was found in the system.'}
                </p>
              </div>
            ) : null}

            {inlineMode !== "history" && <RequestHistoryDates createdAt={renderProjection.identity.createdAt}/>}
            {inlineMode === "history" && activeRequest.completed_at && <WorkflowRow {...requestIdentity.completed} label="Completed" detail={format(new Date(activeRequest.completed_at), "MMM d, yyyy · h:mm a")}/>}
            {inlineMode === "history" && activeRequest.cancelled_at && <WorkflowRow {...requestIdentity.cancelled} label="Cancelled" detail={format(new Date(activeRequest.cancelled_at), "MMM d, yyyy · h:mm a")}/>}
          </SectionCard>
  );
  const historyAndDetails = <>{historySection}<EmergencyIdentitySections request={activeRequest} projection={renderProjection} hideFacility={isPhone} /></>;
  if (inlineMode === "history") {
    const hasAdditionalHistory = loadingOutcome || visitOutcome || normalizedStatus === 'completed' || normalizedStatus === 'cancelled' || activeRequest.completed_at || activeRequest.cancelled_at;
    return <>{hasAdditionalHistory && historySection}<AssignmentTimelineSection request={activeRequest}/></>;
  }

  const body = (
      <div className={inlineMode ? "min-w-0" : isPhone ? "min-w-0 pb-5" : "flex-1 overflow-y-auto p-4 pt-1 sm:p-8 sm:pt-2 no-scrollbar"}>
        <div className="mx-auto max-w-2xl space-y-4">

          {/* Hero / identity card */}
          {!inlineMode && (isPhone ? <ProfileIdentityHero name={patient.name} avatar={patient.avatar} initials={patient.initials} statusPill={buildEmergencyLifecyclePresentation(activeRequest).status.pill}/> : <PanelCard>
            <div className="flex items-start gap-3.5">
              <Avatar className="h-12 w-12 shrink-0 rounded-pill">
                <AvatarImage src={patient.avatar} />
                <AvatarFallback className="text-sm font-semibold">
                  {patient.initials}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0 flex-1">
                <p className="break-words text-[17px] font-semibold leading-tight text-foreground">{patient.name}</p>
                <p className="mt-1 break-words text-xs text-muted-foreground">{requesterUsername !== patient.name ? requesterUsername : vital?.pill?.label}</p>
                {facilityName && <p className="mt-1.5 break-words text-sm text-muted-foreground">{facilityName}</p>}
              </div>
              {!isPhone && vital?.pill && (
                <span className={`shrink-0 rounded-pill px-2.5 py-1 text-[11px] font-semibold ${vital.pill.className}`}>
                  {vital.pill.label}
                </span>
              )}
            </div>
          </PanelCard>)}

          {!inlineMode && isPhone && <p className="px-2 text-sm text-muted-foreground">{facilityName}</p>}
          {/* Cash Payment Approval Action */}
          {showCashApprovalCard && (
            <PanelCard className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-pill bg-destructive/14 text-destructive">
                  <Shield className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[15px] font-semibold leading-tight text-foreground">Review cash payment</h4>
                  <p className="mt-1 text-sm text-muted-foreground">{combinedCash ? (activeRequest.service_type === 'bed' ? 'Approve cash and confirm the bed reservation together.' : 'Approve cash and send an offer to a ready responder.') : (activeRequest.service_type === 'bed' ? 'Confirm payment before accepting the bed request.' : 'Confirm payment before assigning a responder.')}</p>
                </div>
              </div>

              <div className={isPhone ? "px-1 py-2" : "rounded-inner bg-foreground/[0.04] p-4 dark:bg-white/[0.05]"}>
                {isPhone ? <WorkflowRow embedded {...requestIdentity.payment} label="Payment total" detail={renderProjection.paymentDisplay.amountLabel}/> : <>
                  <p className="eyebrow">Payment total</p>
                  <p className="mt-1 text-xl font-bold text-foreground">{renderProjection.paymentDisplay.amountLabel}</p>
                </>}
                <CostBreakdownLines breakdown={renderProjection.paymentDisplay.breakdown} />
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <Button
                  variant="ghost"
                  onClick={handleDecline}
                  disabled={isProcessingApproval || !paymentData || !canReviewCash}
                  className="h-12 w-full rounded-button bg-destructive/10 font-semibold text-destructive hover:bg-destructive/15 hover:text-destructive sm:flex-1"
                >
                  Decline
                </Button>
                {isPhone ? <WorkflowPrimary onClick={handleApprove} disabled={isProcessingApproval || !paymentData || !canReviewCash}>{isProcessingApproval ? 'Processing...' : cashApprovalLabel}</WorkflowPrimary> : <Button
                  onClick={handleApprove}
                  disabled={isProcessingApproval || !paymentData || !canReviewCash}
                  className="h-12 w-full rounded-button font-semibold sm:flex-1"
                >
                  {isProcessingApproval ? 'Processing...' : cashApprovalLabel}
                </Button>}
              </div>

              {!paymentData && (
                <p className="text-xs text-muted-foreground">
                  {detailLoading
                    ? 'Refreshing payment details...'
                    : paymentVisibilityState === 'failed'
                      ? 'Payment details could not be loaded. Refresh the request.'
                      : 'Payment details are not available yet.'}
                </p>
              )}
            </PanelCard>
          )}

          {/* Payment Declined Action */}
          {isPaymentDeclined && canRetryPayment && (
            <PanelCard className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-pill bg-amber-500/10 text-amber-600 dark:text-amber-300">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div className="min-w-0">
                  <h4 className="text-[15px] font-semibold leading-tight text-foreground">Payment Declined</h4>
                  <p className="mt-1 text-sm text-muted-foreground">Retry this request with a different saved payment method.</p>
                </div>
              </div>
              <Button
                onClick={handleRetry}
                disabled={isRetryingPayment}
                className="h-12 w-full rounded-button font-semibold"
              >
                {isRetryingPayment ? 'Retrying...' : 'Retry Payment'}
              </Button>
            </PanelCard>
          )}

          {/* Dispatch Source Indicator */}
          {!inlineMode && activeRequest.ambulance_id && (
            <div className="flex items-center justify-center gap-2 rounded-card bg-foreground/[0.05] p-3 dark:bg-white/[0.07]">
              <Ambulance className="h-4 w-4 text-sky-500" />
              <span className="text-sm font-medium text-sky-600 dark:text-sky-300">Ambulance assigned</span>
            </div>
          )}

          {/* Situation Report */}
          {!inlineMode && (isPhone ? <InfoDisclosure label="Request history and details" groupedContent>{historyAndDetails}</InfoDisclosure> : historyAndDetails)}
          {inlineMode === "review" && !showCashApprovalCard && <p className="px-2 text-sm text-muted-foreground">No payment approval action is currently available.</p>}

          {/* Bottom Actions */}
          {!isPhone && <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:items-center sm:justify-end sm:gap-3">
            <Button
              variant="ghost"
              onClick={() => onClose(false)}
              className="h-12 w-full rounded-button bg-muted/60 font-semibold text-foreground hover:bg-muted sm:w-auto sm:px-8"
            >
              Dismiss
            </Button>
            <Button
              disabled
              variant="ghost"
              className="h-12 w-full rounded-button bg-muted/60 font-semibold text-muted-foreground hover:bg-muted/60 disabled:opacity-100 sm:w-auto sm:px-8"
            >
              Report unavailable
            </Button>
          </div>}

        </div>
      </div>
  );
  if (inlineMode === "review") return body;
  if (isPhone) return <MobileDetailSheet isOpen={isOpen} onClose={() => onClose(false)} title={modalTitle}
    workflowActive onWorkflowClose={() => onClose(false)}
    workflow={<><WorkflowSheetHeader title={modalTitle} subtitle={isPhone ? "Request review" : modalSubtitle} onBack={onBack} backDisabled={isProcessingApproval || isRetryingPayment}/>{body}</>}/>;
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => onClose(false)}
      title={modalTitle}
      subtitle={modalSubtitle}
      icon={<span className="text-muted-foreground">{getEmergencyIcon(activeRequest.service_type)}</span>}
      size="lg"
      managed
    >
      {body}
    </ModalShell>
  );
};
