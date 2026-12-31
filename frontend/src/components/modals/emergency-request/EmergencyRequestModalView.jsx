import React from 'react';
import { Siren } from 'lucide-react';
import { requestIdentity, requestServiceIdentity } from '../../../constants/recordIdentity';
import { useBreakpoint } from '../../../hooks/useBreakpoint';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../../mobile/canon/WorkflowSheetNavigation';
import { WorkflowActions, WorkflowPrimary, WorkflowGroup, WorkflowRow, WorkflowProgress } from '../hospital/HospitalWorkflowLayout';
import { Badge } from '../../ui/badge';
import { Button } from '../../ui/button';
import { ModalShell } from '../../ui/ModalShell';
import { EmergencyRequestFields } from './EmergencyRequestFields';
import { RequestStatusBar } from './RequestStatusBar';
import { getPriorityBg, getPriorityColor, getRequestCoordinates } from './requestModel';

export const EmergencyRequestModalView = ({ isOpen, onClose, controller }) => {
  const {
    formData,
    formId,
    handleSubmit,
    isView,
    lifecyclePresentation,
    modalSubtitle,
    modalTitle,
    submitDisabled,
    submitLabel,
  } = controller;

  const { isPhone, isTablet } = useBreakpoint();
  const compact = isPhone || isTablet;
  const [step,setStep] = React.useState(0);
  React.useEffect(() => { if (isOpen) setStep(0); }, [isOpen]);
  const steps = ['Patient', 'Location and facility', 'Request information', 'Review request'];
  const guided = controller.isCreate;
  const readable = value => value ? value.charAt(0).toUpperCase() + value.slice(1) : '';
  const coordinates = getRequestCoordinates(formData);
  const nextDisabled = step === 0 ? !formData.user_id || controller.usersLoading || Boolean(controller.usersError)
    : step === 1 ? Boolean(controller.manualPickup) || !coordinates.isValid || controller.pickupNeedsConfirmation || (controller.facilityRequired && !formData.hospital_id) : false;
  if (guided) return <MobileDetailSheet isOpen={isOpen} title={modalTitle} mobileStack
    onClose={() => { if (!controller.loading) onClose(false); }} workflowActive onWorkflowClose={() => { if (!controller.loading) onClose(false); }} workflowCloseDisabled={controller.loading}
    workflow={<>
      <WorkflowSheetHeader title={steps[step]} subtitle="New request" onBack={step > 0 ? () => setStep(value => value - 1) : undefined} backDisabled={controller.loading}/>
      <div className="space-y-3 pb-4">
        <WorkflowProgress step={step+1} total={steps.length}/>
        {step < 3 ? <EmergencyRequestFields controller={controller} section={['patient','location','incident'][step]}/> :
          <form id={formId} onSubmit={handleSubmit} className="space-y-3">
            <WorkflowGroup iconRows>
              <WorkflowRow {...requestIdentity.patient} label="Patient" detail={controller.selectedUser?.username || 'Selected patient'} onClick={() => setStep(0)}/>
              <WorkflowRow {...requestIdentity.pickup} label="Pickup" detail={formData.location || (coordinates.hasLatitude ? 'Map location selected' : 'Not reported')} onClick={() => setStep(1)}/>
              {formData.hospital_name && <WorkflowRow {...requestIdentity.facility} label="Facility" detail={formData.hospital_name} onClick={() => setStep(1)}/>}
              <WorkflowRow {...requestServiceIdentity(formData)} label="Service" detail={readable(formData.service_type)} onClick={() => setStep(2)}/>
              <WorkflowRow {...requestIdentity.incident} label="Incident" detail={[readable(formData.emergency_type),readable(formData.priority),formData.description].filter(Boolean).join(' · ')} onClick={() => setStep(2)}/>
            </WorkflowGroup>
          </form>}
      </div>
      <WorkflowActions>{step < 3 ? <WorkflowPrimary key="continue" type="button" disabled={nextDisabled} onClick={event => { event.preventDefault(); setStep(value => value + 1); }}>Continue</WorkflowPrimary>
        : <WorkflowPrimary key="submit" type="submit" form={formId} disabled={submitDisabled}>{submitLabel}</WorkflowPrimary>}</WorkflowActions>
    </>}/>;
  if (compact) return <MobileDetailSheet isOpen={isOpen} title={modalTitle}
    onClose={() => onClose(false)} workflowActive onWorkflowClose={() => onClose(false)}
    workflow={<>
      <WorkflowSheetHeader title={modalTitle} subtitle={modalSubtitle}/>
      <form id={formId} onSubmit={handleSubmit} className="space-y-3 pb-4">
        <RequestStatusBar presentation={lifecyclePresentation}/>
        <EmergencyRequestFields controller={controller}/>
      </form>
      {!isView && <WorkflowActions><WorkflowPrimary type="submit" form={formId} disabled={submitDisabled}>{submitLabel}</WorkflowPrimary></WorkflowActions>}
    </>}/>;
  return (
    <ModalShell
      isOpen={isOpen}
      onClose={() => onClose(false)}
      title={modalTitle}
      subtitle={modalSubtitle}
      icon={<Siren className={`h-4 w-4 ${getPriorityColor(formData.priority)}`} />}
      badge={(
        <Badge className={`rounded-pill px-4 py-1 ${getPriorityBg(formData.priority)} ${getPriorityColor(formData.priority)}`}>
          {formData.priority || 'medium'}
        </Badge>
      )}
      size="lg"
      footer={(
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button
            type="button"
            variant="ghost"
            onClick={() => onClose(false)}
            className="h-12 rounded-button bg-muted/60 px-8 font-semibold active:scale-[0.96]"
          >
            {isView ? 'Close' : 'Cancel'}
          </Button>
          {!isView && (
            <Button
              type="submit"
              form={formId}
              disabled={submitDisabled}
              className="h-12 rounded-button bg-primary px-10 font-semibold text-primary-foreground active:scale-[0.96] hover:bg-primary/90"
            >
              {submitLabel}
            </Button>
          )}
        </div>
      )}
    >
      <form id={formId} onSubmit={handleSubmit} className="space-y-6 px-4 pb-4 pt-1 sm:px-8 sm:pb-8 sm:pt-2">
        <RequestStatusBar presentation={lifecyclePresentation} />
        <EmergencyRequestFields controller={controller} />
      </form>
    </ModalShell>
  );
};
