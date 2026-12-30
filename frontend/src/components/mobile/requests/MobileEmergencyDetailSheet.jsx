import React from 'react';
import { requestIdentity, requestServiceIdentity, bedRequestIdentity } from '../../../constants/recordIdentity';
import { WorkflowGroup, WorkflowRow } from '../../modals/hospital/HospitalWorkflowLayout';
import { ConfirmedActionCard } from '../../console/ConfirmedActionCard';
import { Loader2 } from 'lucide-react';
import { InfoDisclosure } from '../../console/InfoDisclosure';
import { EmergencyDetailsModal } from '../../modals/EmergencyDetailsModal';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { FEEDBACK_TYPES } from '../../../contexts/FeedbackContext';
import { formatRequestDayTime } from '../../../utils/requestDisplay';
import { buildEmergencyLifecyclePresentation } from '../../pages/requests/emergencyLifecyclePresentation';
import { buildMobileRequestDetailModel, getMobileRequestServiceLabel } from './mobileEmergencyModel';
import { CopilotActionButton, createEmergencyNextActionRequest } from '../../../features/copilot';

const FEEDBACK = {
  accept: {pending:'Accepting bed request…',title:'Bed request accepted',detail:'Acceptance confirmed'},
  offer: {pending:'Sending responder offer…',title:'Responder offer sent',detail:'Awaiting responder acceptance'},
  approve_accept: {pending:'Approving cash and accepting bed…',title:'Bed request accepted',detail:'Cash approved · Reservation confirmed'},
  approve_offer: {pending:'Approving cash and dispatching…',title:'Responder offer sent',detail:'Cash approved · Awaiting responder'},
  approve: {pending:'Approving cash…',title:'Cash approved',detail:'Payment confirmed'},
  decline: {pending:'Declining cash…',title:'Cash declined',detail:'Payment decision recorded',quiet:true,...requestIdentity.declined},
  complete: {pending:'Completing request…',title:'Request completed',detail:'Completion confirmed'},
  cancel: {pending:'Cancelling request…',title:'Request cancelled',detail:'Cancellation confirmed',quiet:true,...requestIdentity.cancelled},
};

const MOBILE_ACTION_META = {
  review: requestIdentity.review,
  dispatch: requestIdentity.dispatch,
  complete: requestIdentity.completed,
  details: requestIdentity.details,
};

export const MobileEmergencyDetailSheet = ({
  controller,
  embedded = false,
  hostScroll = false,
  onClose,
  collapse = false,
  collapseAsClose = false,
  initialFocusedDetails = false,
  canManageRequests,
  canOpenFinance,
  canCompleteRequest,
  onView,
  onDispatch,
  onComplete,
  onProcessCash,
  onCancel,
  onRefresh,
}) => {
  const {
    activeRequest,
    identityProjection,
    setActiveRequestId,
    activeLocationLabel,
    activeDestinationLabel,
    triggerFromEvent,
    inlineDispatch, runInlineDispatch, refreshInlineDispatch, dismissInlineDispatch,
  } = controller;

  if (!activeRequest) return null;

  const detail = buildMobileRequestDetailModel(activeRequest, identityProjection);
  const lifecycle = buildEmergencyLifecyclePresentation(activeRequest, {
    canManage: Boolean(canManageRequests),
    canComplete: Boolean(canCompleteRequest?.(activeRequest)),
    receivers: {
      details: hostScroll || typeof onView === 'function',
      dispatch: typeof onDispatch === 'function',
      complete: typeof onComplete === 'function',
      retryPayment: false,
      cancel: typeof onCancel === 'function',
    },
  });
  const {
    projection,
    name,
    facility,
    location,
    responder,
    phone,
    phoneHref,
    patientEmail,
    coordinates,
    displayId,
    isAmbulanceService,
    paymentParts,
    hasPayment,
    vehicleParts,
    bedParts,
  } = detail;
  const callbacks = {
    review: onView,
    details: onView,
    dispatch: onDispatch,
    complete: onComplete,
  };
  const confirmThen = (callback,kind) => () => callback?.(activeRequest,{
    onInlineConfirm: command=>runInlineDispatch?.(activeRequest,command,kind),
  });
  const toMobileAction = (action) => {
    const callback = callbacks[action?.kind];
    const inlineReview = hostScroll && action?.kind === 'review';
    if (!action?.available || !inlineReview && typeof callback !== 'function') return undefined;
    const meta = MOBILE_ACTION_META[action.kind] || {};
    return {
      label: action.label,
      icon: action.kind === 'dispatch' && lifecycle.service.isBed ? bedRequestIdentity(activeRequest).icon : meta.icon,
      tone: meta.tone,
      onClick: action.kind === 'review' || action.kind === 'details' ? () => {
        setActiveRequestId(null);
        callback(activeRequest, () => setActiveRequestId(activeRequest.id));
      } : action.kind === 'dispatch' ? () => runInlineDispatch?.(activeRequest,callback) : confirmThen(callback,'complete'),
    };
  };
  const primaryAction = lifecycle.actions.primary.kind === 'details' ? undefined : toMobileAction(lifecycle.actions.primary);
  const offerConfirmed=inlineDispatch?.phase==='confirmed' && ['offer','approve_offer'].includes(inlineDispatch?.kind);
  const offerAccepted=offerConfirmed && lifecycle.assignment.hasAccepted && ['accepted','arrived','completed'].includes(lifecycle.status.key);
  const offerReleased=offerConfirmed && !lifecycle.assignment.hasOffer && !offerAccepted;
  const feedback=offerConfirmed && lifecycle.status.key==='cancelled' ? FEEDBACK.cancel
    : offerConfirmed && lifecycle.status.key==='completed' ? FEEDBACK.complete
    : offerAccepted && lifecycle.status.key==='arrived' ? {title:lifecycle.arrival.acknowledged?'Arrival confirmed':'Responder arrived',detail:lifecycle.arrival.acknowledged?'Patient confirmation received':'Awaiting patient confirmation'}
    : offerAccepted ? {title:'Responder accepted',detail:'Response confirmed'}
    : offerReleased ? {title:'Offer no longer active',detail:'Review the current request status',quiet:true,...requestIdentity.offerWindow}
    : FEEDBACK[inlineDispatch?.kind] || FEEDBACK[inlineDispatch?.isBed?'accept':'offer'];
  const actionBusy = inlineDispatch?.phase === "pending";
  const actionUncertain = inlineDispatch?.phase === "uncertain";
  const actionBlocked = actionBusy || actionUncertain;
  const isReview = lifecycle.actions.primary.kind === 'review' && primaryAction;
  const nextMilestone = lifecycle.actions.nextMilestone;
  const arrivalConfirmation = lifecycle.arrival.acknowledged
    ? `Confirmed ${formatRequestDayTime(lifecycle.arrival.patientAcknowledgedAt)}`
    : lifecycle.status.key === 'arrived' ? 'Awaiting patient confirmation' : null;
  const copilotRequest = createEmergencyNextActionRequest({
    requestId: activeRequest.id,
    serviceType: isAmbulanceService ? 'ambulance' : 'bed',
    paymentStatus: projection.paymentDisplay.status,
    heading: displayId ? `Request ${displayId}` : 'Emergency request',
    statusLabel: lifecycle.status.label,
    primaryAction: lifecycle.actions.primary,
    nextMilestone,
    arrivalConfirmation,
    paymentValue: hasPayment ? paymentParts.join(' \u00b7 ') : null,
    responderValue: isAmbulanceService ? responder : null,
    destinationValue: projection.destinationDisplay.hasDestination
      ? activeDestinationLabel || projection.destinationDisplay.label
      : null,
    canOpenFinance,
  });

  // The same scoped record supplies the responder and dispatcher overview.
  // These are patient-reported values, not a clinical assessment or a new
  // permission check. Distinguish missing pickup from a known destination.
  const showRideContext = isAmbulanceService && !lifecycle.status.terminal;
  const reported = projection.reportedIncidentDisplay;
  const pickupLabel = activeLocationLabel || (location === 'Location shared' && !coordinates ? 'Location not available' : location);
  const destinationLabel = projection.destinationDisplay.hasDestination
    ? activeDestinationLabel || projection.destinationDisplay.label
    : 'Not recorded';
  const contactLabel = phoneHref ? phone : phone && phone !== 'No contact'
    ? 'Phone not usable' : 'No phone contact';

  const summaryFacts = [
        { ...requestIdentity.facility, label: 'Facility', value: facility },
        lifecycle.service.isBed && bedParts.length > 0 && { ...bedRequestIdentity(activeRequest), label: 'Bed', value: bedParts.join(' \u00b7 ') },
        hasPayment && !isReview && projection.paymentDisplay.status !== 'completed' && { ...requestIdentity.payment, label: 'Payment', value: paymentParts.join(' \u00b7 ') },
        isAmbulanceService && !lifecycle.status.terminal && projection.responderDisplay.hasResponder && { ...requestIdentity.responder, label: 'Responder', valueOnRight: true, value: responder },
  ].filter(Boolean);

  return (
    <MobileDetailSheet
      key={activeRequest.id}
      isOpen
      embedded={embedded}
      hostScroll={hostScroll}
      initialFocusedDetails={initialFocusedDetails}
      onCollapse={collapse ? onClose : undefined}
      collapseAsClose={collapseAsClose}
      collapseLabel={collapseAsClose ? "Close request details" : "Collapse request details"}
      summaryWorkflow
      profileHero
      profileCentered={!showRideContext}
      compactSummary
      secondaryFocus
      secondaryIdentity={requestIdentity.details}
      workflowDisclosure
      onClose={hostScroll ? undefined : onClose || (() => {if(!actionBusy)setActiveRequestId(null);})}
      summaryCloseDisabled={actionBusy}
      icon={requestServiceIdentity(activeRequest).icon}
      iconTone={lifecycle.progress.tone}
      avatarUrl={projection.patientDisplay.avatar}
      avatarInitials={projection.patientDisplay.initials}
      eyebrow={`${getMobileRequestServiceLabel(activeRequest)} request`}
      title={name}
      statusPill={lifecycle.status.pill}
      vital={{ ...lifecycle.progress, label: null, animateAdvance: true, awaiting: lifecycle.service.isAmbulance && lifecycle.assignment.hasOffer && lifecycle.status.key==='in_progress' }}
      secondaryLabel="Details"
      secondaryIslands={[
        activeRequest.created_at && { ...requestIdentity.locationUpdated, label: "Created", value: formatRequestDayTime(activeRequest.created_at), valueOnRight: true },
        embedded && lifecycle.service.isBed && projection.serviceDisplay.bedCount && { ...bedRequestIdentity(activeRequest), label: 'Bed count', valueOnRight: true, value: projection.serviceDisplay.bedCount },
        projection.reportedIncidentDisplay.incident && { ...requestIdentity.incident, label: 'Reported incident', value: projection.reportedIncidentDisplay.incident },
        projection.reportedIncidentDisplay.description && { ...requestIdentity.clinicalRecord, label: 'Reported description', value: projection.reportedIncidentDisplay.description },
        projection.reportedIncidentDisplay.triageUrgency && { ...requestIdentity.priority, label: 'Reported triage urgency', valueOnRight: true, value: projection.reportedIncidentDisplay.triageUrgency },
        phone && { ...requestIdentity.phone, label: 'Phone', valueOnRight: true, value: phone, href: phoneHref || undefined },
        isAmbulanceService && (lifecycle.status.terminal || !projection.responderDisplay.hasResponder) && { ...requestIdentity.responder, label: 'Responder', valueOnRight: true, value: responder },
        (lifecycle.status.key === 'arrived' || lifecycle.arrival.acknowledged) && {
          ...requestIdentity.arrived,
          label: 'Patient arrival', valueOnRight: true,
          value: lifecycle.arrival.acknowledged
            ? `Confirmed ${formatRequestDayTime(lifecycle.arrival.patientAcknowledgedAt)}`
            : 'Awaiting patient confirmation',
        },
        isAmbulanceService && !lifecycle.status.terminal && projection.responderDisplay.hasResponder && {
          ...requestIdentity.eta,
          label: 'ETA', valueOnRight: true,
          value: projection.responderDisplay.etaLabel,
        },
        isAmbulanceService && projection.responderDisplay.hasResponder && projection.responderDisplay.locationFreshness && {
          ...requestIdentity.locationUpdated, label: 'Responder location', valueOnRight: true, value: projection.responderDisplay.locationFreshness.label,
        },
        isAmbulanceService && projection.serviceDisplay.hasAmbulanceType && {
          ...requestIdentity.ambulanceType,
          label: 'Ambulance type', valueOnRight: true,
          value: projection.serviceDisplay.ambulanceTypeLabel,
        },
        isAmbulanceService && vehicleParts.length > 0 && {
          ...requestIdentity.vehicle,
          label: 'Vehicle', valueOnRight: true,
          value: vehicleParts.join(' \u00b7 '),
        },
        {
          ...requestIdentity.pickup,
          label: isAmbulanceService ? 'Pickup' : 'Location',
          value: isAmbulanceService ? pickupLabel : activeLocationLabel || location,
          href: projection.locationDisplay.canOpenExternalMap && coordinates
            ? `https://maps.google.com/?q=${coordinates.lat},${coordinates.lng}`
            : undefined,
        },
        projection.destinationDisplay.hasDestination && {
          ...requestIdentity.destination, label: 'Destination', value: activeDestinationLabel || projection.destinationDisplay.label,
          href: projection.destinationDisplay.coordinates
            ? `https://maps.google.com/?q=${projection.destinationDisplay.coordinates.lat},${projection.destinationDisplay.coordinates.lng}`
            : undefined,
        },
        hasPayment && !isReview && projection.paymentDisplay.status === 'completed' && { ...requestIdentity.payment, label: 'Payment', value: paymentParts.join(' \u00b7 ') },
        patientEmail && { ...requestIdentity.email, label: 'Email', value: patientEmail, href: `mailto:${patientEmail}` },
        displayId && {
          ...requestIdentity.reference,
          label: 'Reference',
          value: displayId,
          onPress: (event) => {
            navigator.clipboard?.writeText(String(displayId))?.catch(() => {});
            triggerFromEvent(event, {
              variant: FEEDBACK_TYPES.SUCCESS,
              color: 'hsl(var(--spark))',
              haptic: true,
              sound: true,
            });
          },
        },
        projection.doctorDisplay.hasDoctor && { ...requestIdentity.doctor, label: 'Doctor', value: projection.doctorDisplay.label },
        projection.doctorDisplay.hasDoctor && projection.doctorDisplay.specialty && { ...requestIdentity.specialty, label: 'Doctor specialty', value: projection.doctorDisplay.specialty },
        projection.responderDisplay.hasResponder && projection.responderDisplay.phone && { ...requestIdentity.contact, label: 'Responder contact', value: projection.responderDisplay.phone },
      ]}
      disclosureChildren={<EmergencyDetailsModal inlineMode="history" isOpen request={activeRequest} onClose={()=>setActiveRequestId(null)}/>}
      primary={primaryAction}
      summaryActions={<>
        {showRideContext && <dl aria-label="Ride context" data-request-ride-context className="surface-card rounded-card space-y-2 px-3 py-3 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div className="min-w-0"><dt className="text-muted-foreground">Reported urgency</dt><dd className={`mt-0.5 break-words font-semibold ${reported.triageUrgency ? 'text-foreground' : 'text-muted-foreground'}`}>{reported.triageUrgency || 'Not reported'}</dd></div>
            <div className="min-w-0"><dt className="text-muted-foreground">Reported incident</dt><dd className="mt-0.5 break-words font-medium">{reported.incident || 'Not reported'}</dd></div>
          </div>
          {reported.description && <div><dt className="sr-only">Reported description</dt><dd className="line-clamp-2 break-words text-muted-foreground">{reported.description}</dd></div>}
          <div className="grid grid-cols-[5rem_minmax(0,1fr)] items-start gap-2"><dt className="text-muted-foreground">Pickup</dt><dd className="break-words font-medium">{pickupLabel}</dd></div>
          <div className="grid grid-cols-[5rem_minmax(0,1fr)] items-start gap-2"><dt className="text-muted-foreground">Destination</dt><dd className="break-words font-medium">{destinationLabel}</dd></div>
          <div className="grid grid-cols-[5rem_minmax(0,1fr)] items-start gap-2"><dt className="text-muted-foreground">Patient phone</dt><dd className="break-words font-medium">{contactLabel}</dd></div>
        </dl>}
        {actionBusy && <div data-request-command-pending role="status" className="flex min-h-14 items-center gap-3 rounded-inner bg-sky-500/10 px-3 py-2 text-sm text-foreground"><Loader2 className="h-5 w-5 motion-safe:animate-spin text-sky-500" aria-hidden="true"/>{feedback.pending}</div>}
        {inlineDispatch?.phase==='confirmed' && <ConfirmedActionCard title={feedback.title} detail={feedback.detail} celebrate={!feedback.quiet} tone={feedback.tone} icon={feedback.icon} onDismiss={dismissInlineDispatch}/>}
        {inlineDispatch?.phase==='error' || inlineDispatch?.phase==='notice' || actionUncertain ? <div role="status" data-request-command-message className={`space-y-1 rounded-inner ${inlineDispatch.receipt ? 'bg-sky-500/10' : 'bg-amber-500/10'} px-3 py-2 text-sm text-foreground`}><p>{inlineDispatch.message}</p>{actionUncertain && <button type="button" className="min-h-11 text-sm font-medium underline" onClick={refreshInlineDispatch}>Refresh request</button>}</div> : null}
        {!actionBlocked && primaryAction && (isReview ? <InfoDisclosure label={primaryAction.label} icon={primaryAction.icon} suggested groupedContent lazy>
          <EmergencyDetailsModal inlineMode="review" isOpen request={activeRequest} onClose={()=>{}} onInlinePayment={(kind,command,paymentId)=>runInlineDispatch?.(activeRequest,async()=>{const result=await command();try{await onRefresh?.();}catch{}return result;},kind,paymentId)}/>
        </InfoDisclosure> : <WorkflowRow label={primaryAction.label} icon={primaryAction.icon} tone={primaryAction.tone} suggested onClick={primaryAction.onClick}/>)}
        {!actionBlocked && !primaryAction && nextMilestone && <div role="status" data-request-next-milestone><WorkflowRow {...requestIdentity[nextMilestone.identity]} label={nextMilestone.label} detail={nextMilestone.detail} summary/></div>}
        <WorkflowGroup iconRows>
          {summaryFacts.map(({label,value,icon,tone}) => <WorkflowRow key={label} label={label} detail={value} icon={icon} tone={tone} valueOnRight summary/>)}
        </WorkflowGroup>
      </>}
    >
      {lifecycle.actions.cancel.available && <WorkflowRow label={lifecycle.actions.cancel.label} {...requestIdentity.cancel} disabled={actionBlocked} onClick={confirmThen(onCancel,'cancel')}/>}
      {!actionBlocked && <CopilotActionButton
        compact
        label="Explain next action"
        request={copilotRequest}
      />}
      {!actionBlocked && lifecycle.actionState.canProcessCash && typeof onProcessCash === 'function' && (
        <button
          type="button"
          onClick={() => onProcessCash(activeRequest)}
          className="h-12 w-full rounded-button bg-muted/25 text-sm font-semibold text-muted-foreground transition-all hover:bg-foreground/10 hover:text-foreground active:scale-[0.96]"
        >
          Cash settlement handled in Finance
        </button>
      )}
    </MobileDetailSheet>
  );
};
