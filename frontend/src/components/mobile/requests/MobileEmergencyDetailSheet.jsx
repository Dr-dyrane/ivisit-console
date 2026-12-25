import React from 'react';
import {
  Ambulance, BedDouble, Calendar, CheckCheck, ClipboardCheck, Clock,
  CreditCard, Eye, Hash, Hospital, Mail, MapPin, Navigation, Phone, Send, Trash2, X,
} from 'lucide-react';
import { WorkflowGroup, WorkflowRow } from '../../modals/hospital/HospitalWorkflowLayout';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { FEEDBACK_TYPES } from '../../../contexts/FeedbackContext';
import { formatRequestDayTime } from '../../../utils/requestDisplay';
import { buildEmergencyLifecyclePresentation } from '../../pages/requests/emergencyLifecyclePresentation';
import { buildMobileRequestDetailModel, getMobileRequestServiceLabel } from './mobileEmergencyModel';
import { CopilotActionButton, createEmergencyNextActionRequest } from '../../../features/copilot';

const MOBILE_ACTION_META = {
  review: { icon: ClipboardCheck },
  dispatch: { icon: Send },
  complete: { icon: CheckCheck },
  details: { icon: Eye },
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
    setActiveRequestId,
    activePlace,
    triggerFromEvent,
  } = controller;

  if (!activeRequest) return null;

  const detail = buildMobileRequestDetailModel(activeRequest);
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
      icon: action.kind === 'dispatch' && lifecycle.service.isBed ? BedDouble : meta.icon,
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

  return (
    <MobileDetailSheet
      isOpen
      summaryWorkflow
      onClose={() => setActiveRequestId(null)}
      icon={isAmbulanceService ? Ambulance : lifecycle.service.isBed ? BedDouble : ClipboardCheck}
      iconTone={lifecycle.progress.tone}
      avatarUrl={projection.patientDisplay.avatar}
      avatarInitials={projection.patientDisplay.initials}
      eyebrow={getMobileRequestServiceLabel(activeRequest)}
      title={name}
      statusPill={lifecycle.status.pill}
      vital={{ ...lifecycle.progress, label: 'Request status' }}
      islands={[
        phone && { icon: Phone, label: 'Phone', value: phone, href: phoneHref || undefined },
        { icon: Hospital, label: 'Facility', tone: 'info', value: facility },
        isAmbulanceService && { icon: Ambulance, label: 'Responder', tone: 'brand', value: responder },
        (lifecycle.status.key === 'arrived' || lifecycle.arrival.acknowledged) && {
          icon: CheckCheck,
          label: 'Patient arrival',
          value: lifecycle.arrival.acknowledged
            ? `Confirmed ${formatRequestDayTime(lifecycle.arrival.patientAcknowledgedAt)}`
            : 'Awaiting patient confirmation',
        },
        isAmbulanceService && !lifecycle.status.terminal && projection.responderDisplay.hasResponder && {
          icon: Clock,
          label: 'ETA',
          value: projection.responderDisplay.etaLabel,
        },
        isAmbulanceService && projection.responderDisplay.hasResponder && projection.responderDisplay.locationFreshness && {
          icon: MapPin, label: "Responder location", value: projection.responderDisplay.locationFreshness.label,
        },
        isAmbulanceService && projection.serviceDisplay.hasAmbulanceType && {
          icon: Ambulance,
          label: 'Ambulance type',
          value: projection.serviceDisplay.ambulanceTypeLabel,
        },
        isAmbulanceService && vehicleParts.length > 0 && {
          icon: Ambulance,
          label: 'Vehicle',
          value: vehicleParts.join(' \u00b7 '),
        },
        lifecycle.service.isBed && bedParts.length > 0 && {
          icon: BedDouble,
          label: 'Bed', tone: 'brand',
          value: bedParts.join(' \u00b7 '),
        },
        {
          icon: MapPin,
          label: 'Location',
          value: activePlace?.shortLabel || location,
          href: projection.locationDisplay.canOpenExternalMap && coordinates
            ? `https://maps.google.com/?q=${coordinates.lat},${coordinates.lng}`
            : undefined,
        },
        projection.destinationDisplay.hasDestination && {
          icon: Navigation, label: 'Destination', value: projection.destinationDisplay.label,
          href: projection.destinationDisplay.coordinates
            ? `https://maps.google.com/?q=${projection.destinationDisplay.coordinates.lat},${projection.destinationDisplay.coordinates.lng}`
            : undefined,
        },
        hasPayment && { icon: CreditCard, label: 'Payment', tone: 'info', value: paymentParts.join(' \u00b7 ') },
      ]}
      secondaryLabel="More request information"
      secondaryIslands={[
        patientEmail && { icon: Mail, label: 'Email', value: patientEmail, href: `mailto:${patientEmail}` },
        displayId && {
          icon: Hash,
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
        { icon: Calendar, label: 'Created', value: formatRequestDayTime(activeRequest.created_at) },
        lifecycle.status.terminal && activeRequest.completed_at && {
          icon: CheckCheck,
          label: 'Completed',
          value: formatRequestDayTime(activeRequest.completed_at),
        },
        lifecycle.status.terminal && activeRequest.cancelled_at && {
          icon: X,
          label: 'Cancelled',
          value: formatRequestDayTime(activeRequest.cancelled_at),
        },
      ]}
      primary={primaryAction}
      secondary={secondaryAction}
      summaryActions={<WorkflowGroup iconRows>
        {primaryAction && <WorkflowRow label={primaryAction.label} icon={primaryAction.icon} tone="primary" onClick={primaryAction.onClick}/>}
        {secondaryAction && !(lifecycle.actions.primary.kind === 'review' && lifecycle.actions.secondary[0]?.kind === 'details') && <WorkflowRow label={secondaryAction.label} icon={secondaryAction.icon} onClick={secondaryAction.onClick}/>}
        {lifecycle.actions.cancel.available && <WorkflowRow label={lifecycle.actions.cancel.label} icon={Trash2} tone="danger" onClick={closeThen(onCancel)}/>}
      </WorkflowGroup>}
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
