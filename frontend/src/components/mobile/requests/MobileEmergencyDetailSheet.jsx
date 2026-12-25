import React from 'react';
import { requestIdentity, requestServiceIdentity, bedRequestIdentity } from '../../../constants/recordIdentity';
import { WorkflowGroup, WorkflowRow } from '../../modals/hospital/HospitalWorkflowLayout';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { FEEDBACK_TYPES } from '../../../contexts/FeedbackContext';
import { formatRequestDayTime } from '../../../utils/requestDisplay';
import { buildEmergencyLifecyclePresentation } from '../../pages/requests/emergencyLifecyclePresentation';
import { buildMobileRequestDetailModel, getMobileRequestServiceLabel } from './mobileEmergencyModel';
import { CopilotActionButton, createEmergencyNextActionRequest } from '../../../features/copilot';

const MOBILE_ACTION_META = {
  review: requestIdentity.review,
  dispatch: requestIdentity.dispatch,
  complete: requestIdentity.completed,
  details: requestIdentity.details,
};

export const MobileEmergencyDetailSheet = ({
  controller,
  canManageRequests,
  canOpenFinance,
  canCompleteRequest,
  onView,
  onDispatch,
  onComplete,
  onProcessCash,
  onCancel,
}) => {
  const {
    activeRequest,
    identityProjection,
    setActiveRequestId,
    activePlace,
    triggerFromEvent,
  } = controller;

  if (!activeRequest) return null;

  const detail = buildMobileRequestDetailModel(activeRequest, identityProjection);
  const lifecycle = buildEmergencyLifecyclePresentation(activeRequest, {
    canManage: Boolean(canManageRequests),
    canComplete: Boolean(canCompleteRequest?.(activeRequest)),
    receivers: {
      details: typeof onView === 'function',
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
  const closeThen = (callback) => () => {
    setActiveRequestId(null);
    callback?.(activeRequest);
  };
  const toMobileAction = (action) => {
    const callback = callbacks[action?.kind];
    if (!action?.available || typeof callback !== 'function') return undefined;
    const meta = MOBILE_ACTION_META[action.kind] || {};
    return {
      label: action.label,
      icon: action.kind === 'dispatch' && lifecycle.service.isBed ? bedRequestIdentity(activeRequest).icon : meta.icon,
      tone: meta.tone,
      onClick: action.kind === 'review' || action.kind === 'details' ? () => {
        setActiveRequestId(null);
        callback(activeRequest, () => setActiveRequestId(activeRequest.id));
      } : closeThen(callback),
    };
  };
  const primaryAction = toMobileAction(lifecycle.actions.primary);
  const secondaryAction = toMobileAction(lifecycle.actions.secondary[0]);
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
    arrivalConfirmation,
    paymentValue: hasPayment ? paymentParts.join(' \u00b7 ') : null,
    responderValue: isAmbulanceService ? responder : null,
    destinationValue: projection.destinationDisplay.hasDestination
      ? projection.destinationDisplay.label
      : null,
    canOpenFinance,
  });

  const summaryFacts = [
        { ...requestIdentity.facility, label: 'Facility', value: facility },
        lifecycle.service.isBed && bedParts.length > 0 && { ...bedRequestIdentity(activeRequest), label: 'Bed', value: bedParts.join(' \u00b7 ') },
        hasPayment && projection.paymentDisplay.status !== 'completed' && { ...requestIdentity.payment, label: 'Payment', value: paymentParts.join(' \u00b7 ') },
        isAmbulanceService && !lifecycle.status.terminal && projection.responderDisplay.hasResponder && { ...requestIdentity.responder, label: 'Responder', value: responder },
  ].filter(Boolean);

  return (
    <MobileDetailSheet
      isOpen
      summaryWorkflow
      profileHero
      workflowDisclosure
      onClose={() => setActiveRequestId(null)}
      icon={requestServiceIdentity(activeRequest).icon}
      iconTone={lifecycle.progress.tone}
      avatarUrl={projection.patientDisplay.avatar}
      avatarInitials={projection.patientDisplay.initials}
      eyebrow={`${getMobileRequestServiceLabel(activeRequest)} request`}
      title={name}
      statusPill={lifecycle.status.pill}
      vital={{ ...lifecycle.progress, label: 'Request status' }}
      secondaryLabel="More request information"
      secondaryIslands={[
        phone && { ...requestIdentity.phone, label: 'Phone', value: phone, href: phoneHref || undefined },
        isAmbulanceService && (lifecycle.status.terminal || !projection.responderDisplay.hasResponder) && { ...requestIdentity.responder, label: 'Responder', value: responder },
        (lifecycle.status.key === 'arrived' || lifecycle.arrival.acknowledged) && {
          ...requestIdentity.arrived,
          label: 'Patient arrival',
          value: lifecycle.arrival.acknowledged
            ? `Confirmed ${formatRequestDayTime(lifecycle.arrival.patientAcknowledgedAt)}`
            : 'Awaiting patient confirmation',
        },
        isAmbulanceService && !lifecycle.status.terminal && projection.responderDisplay.hasResponder && {
          ...requestIdentity.eta,
          label: 'ETA',
          value: projection.responderDisplay.etaLabel,
        },
        isAmbulanceService && projection.responderDisplay.hasResponder && projection.responderDisplay.locationFreshness && {
          ...requestIdentity.locationUpdated, label: "Responder location", value: projection.responderDisplay.locationFreshness.label,
        },
        isAmbulanceService && projection.serviceDisplay.hasAmbulanceType && {
          ...requestIdentity.ambulanceType,
          label: 'Ambulance type',
          value: projection.serviceDisplay.ambulanceTypeLabel,
        },
        isAmbulanceService && vehicleParts.length > 0 && {
          ...requestIdentity.vehicle,
          label: 'Vehicle',
          value: vehicleParts.join(' \u00b7 '),
        },
        {
          ...requestIdentity.pickup,
          label: 'Location',
          value: activePlace?.shortLabel || location,
          href: projection.locationDisplay.canOpenExternalMap && coordinates
            ? `https://maps.google.com/?q=${coordinates.lat},${coordinates.lng}`
            : undefined,
        },
        projection.destinationDisplay.hasDestination && {
          ...requestIdentity.destination, label: 'Destination', value: projection.destinationDisplay.label,
          href: projection.destinationDisplay.coordinates
            ? `https://maps.google.com/?q=${projection.destinationDisplay.coordinates.lat},${projection.destinationDisplay.coordinates.lng}`
            : undefined,
        },
        hasPayment && projection.paymentDisplay.status === 'completed' && { ...requestIdentity.payment, label: 'Payment', value: paymentParts.join(' \u00b7 ') },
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
        { ...requestIdentity.created, label: 'Created', value: formatRequestDayTime(activeRequest.created_at) },
        lifecycle.status.terminal && activeRequest.completed_at && {
          ...requestIdentity.completed,
          label: 'Completed',
          value: formatRequestDayTime(activeRequest.completed_at),
        },
        lifecycle.status.terminal && activeRequest.cancelled_at && {
          ...requestIdentity.declined,
          label: 'Cancelled',
          value: formatRequestDayTime(activeRequest.cancelled_at),
        },
      ]}
      primary={primaryAction}
      secondary={secondaryAction}
      summaryActions={<WorkflowGroup iconRows>
        {primaryAction && <WorkflowRow label={primaryAction.label} icon={primaryAction.icon} tone={primaryAction.tone} onClick={primaryAction.onClick}/>}
        {secondaryAction && !(lifecycle.actions.primary.kind === 'review' && lifecycle.actions.secondary[0]?.kind === 'details') && <WorkflowRow label={secondaryAction.label} icon={secondaryAction.icon} tone={secondaryAction.tone} onClick={secondaryAction.onClick}/>}
        {summaryFacts.map(({label,value,icon,tone}) => <WorkflowRow key={label} label={label} detail={value} icon={icon} tone={tone} summary/>)}
      </WorkflowGroup>}
      disclosureChildren={lifecycle.actions.cancel.available && <WorkflowGroup iconRows><WorkflowRow label={lifecycle.actions.cancel.label} {...requestIdentity.cancel} onClick={closeThen(onCancel)}/></WorkflowGroup>}
    >
      <CopilotActionButton
        label="Explain next action"
        request={copilotRequest}
        onBeforeOpen={() => setActiveRequestId(null)}
      />
      {lifecycle.actionState.canProcessCash && typeof onProcessCash === 'function' && (
        <button
          type="button"
          onClick={() => onProcessCash(activeRequest)}
          className="h-12 w-full rounded-button bg-muted/25 text-sm font-semibold text-muted-foreground transition-all hover:bg-muted/35 active:scale-[0.96]"
        >
          Cash settlement handled in Finance
        </button>
      )}
    </MobileDetailSheet>
  );
};
