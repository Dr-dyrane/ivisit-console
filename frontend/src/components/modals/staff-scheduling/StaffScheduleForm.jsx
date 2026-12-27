import React, { useLayoutEffect, useRef, useState } from 'react';
import { Building2, CalendarDays, Check, Clock, Moon, Sun, Sunset, Trash2, UserRound } from 'lucide-react';
import { WorkflowActions, WorkflowGroup, WorkflowHeading, WorkflowInput, WorkflowPrimary, WorkflowProgress, WorkflowRow } from '../hospital/HospitalWorkflowLayout';
import { validateScheduleDraft } from '../../../services/staff-scheduling/projection';
import { formatScheduleDate, formatScheduleTime } from './schedulePresentation';

const stages = ['clinician', 'date', 'timing', 'booking', 'review'];
const titles = { clinician: 'Choose clinician', date: 'Choose date', timing: 'Shift timing', booking: 'Patient booking', review: 'Review shift' };
const types = [
  { key: 'day', label: 'Day', icon: Sun, tone: 'warning' },
  { key: 'evening', label: 'Evening', icon: Sunset, tone: 'primary' },
  { key: 'night', label: 'Night', icon: Moon, tone: 'muted' },
];
const editableKeys = ['date', 'shift_type', 'start_time', 'end_time', 'is_available'];
const ErrorText = ({ children }) => children ? <p className="px-2 text-xs font-medium text-destructive" role="alert">{children}</p> : null;

export const StaffScheduleForm = ({ controller }) => {
  const { activeTab, cancelForm, canMutate, draft, formErrors, mutationPending, selectedFacility, setDraft, staffList, submit, window } = controller;
  const isEdit = activeTab === 'edit';
  const [stage, setStage] = useState(isEdit ? 'review' : 'clinician');
  const [returnToReview, setReturnToReview] = useState(false);
  const initialDraft = useRef({ ...draft });
  const editSnapshot = useRef(null);
  const scrollRef = useRef(null);
  const [attempted, setAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const submitLock = useRef(false);
  const busy = mutationPending || submitting;
  const locked = busy || !canMutate;
  const errors = validateScheduleDraft(draft, window);
  if (!staffList.some(staff => staff.doctor_id === draft.doctor_id)) errors.doctor_id = 'Choose a clinician at this facility.';
  const changed = editableKeys.some(key => draft[key] !== initialDraft.current[key]);
  const clinician = staffList.find(staff => staff.doctor_id === draft.doctor_id);
  const currentType = types.find(type => type.key === draft.shift_type);
  const update = (field, value) => setDraft(current => ({ ...current, [field]: value }));
  const fieldErrors = {
    clinician: ['doctor_id'],
    date: ['date'],
    timing: ['shift_type', 'start_time', 'end_time'],
    booking: [],
  };
  const currentErrors = (fieldErrors[stage] || []).map(key => errors[key]).filter(Boolean);
  const isReview = stage === 'review';

  useLayoutEffect(() => {
    scrollRef.current?.closest('[data-workflow-scrollport]')?.scrollTo?.({ top: 0, behavior: 'instant' });
    if (['clinician', 'booking', 'review'].includes(stage)) scrollRef.current?.focus({ preventScroll: true });
  }, [stage]);

  const openField = next => {
    if (locked) return;
    editSnapshot.current = { ...draft };
    setReturnToReview(true);
    setStage(next);
    setAttempted(false);
  };
  const back = () => {
    if (busy) return;
    if (returnToReview) {
      if (editSnapshot.current) setDraft(editSnapshot.current);
      setStage('review'); setReturnToReview(false); editSnapshot.current = null;
    } else if (isEdit || stage === 'clinician') cancelForm();
    else setStage(stages[stages.indexOf(stage) - 1]);
    setAttempted(false);
  };
  const proceed = () => {
    if (locked) return;
    setAttempted(true);
    if (currentErrors.length) return;
    setStage(returnToReview ? 'review' : stages[stages.indexOf(stage) + 1]);
    setReturnToReview(false); editSnapshot.current = null; setAttempted(false);
  };
  const confirm = async () => {
    if (locked || submitLock.current || (isEdit && !changed)) return;
    setAttempted(true);
    if (Object.keys(errors).length) return;
    submitLock.current = true;
    setSubmitting(true);
    try { await submit(); } finally { submitLock.current = false; setSubmitting(false); }
  };
  const editProps = key => ({ onClick: () => openField(key), disabled: locked });
  const summary = <WorkflowGroup family="field" iconRows>
    <WorkflowRow icon={Building2} label="Facility" detail={selectedFacility?.name || 'Not selected'} valueOnRight summary />
    <WorkflowRow icon={UserRound} label="Clinician" detail={clinician?.name || 'Choose clinician'} valueOnRight summary {...(!isEdit ? editProps('clinician') : {})} />
    <WorkflowRow icon={CalendarDays} label="Date" detail={formatScheduleDate(draft.date)} valueOnRight {...editProps('date')} />
    <WorkflowRow icon={currentType?.icon || Clock} tone={currentType?.tone} label="Shift type" detail={currentType?.label || 'Not selected'} valueOnRight {...editProps('timing')} />
    <WorkflowRow icon={Clock} label="Time" detail={`${formatScheduleTime(draft.start_time)}–${formatScheduleTime(draft.end_time)}`} valueOnRight {...editProps('timing')} />
    <WorkflowRow icon={CalendarDays} label="Patient booking" detail={draft.is_available ? 'Available' : 'Unavailable'} valueOnRight {...editProps('booking')} />
  </WorkflowGroup>;

  return <form onSubmit={event => { event.preventDefault(); if (isReview) confirm(); else proceed(); }}
    className="min-w-0 space-y-3 pb-5" data-shift-workflow-stage={stage}>
    <WorkflowHeading title={isReview && isEdit && !changed ? 'Shift details' : titles[stage]} onBack={back} backDisabled={busy} closeDisabled={busy} />
    {!isEdit && !returnToReview && <WorkflowProgress step={stages.indexOf(stage) + 1} total={stages.length} />}
    <div tabIndex={-1} ref={scrollRef} className="space-y-3">
      {stage === 'clinician' && <>
        <p className="px-2 text-xs text-muted-foreground">{selectedFacility?.name}</p>
        {staffList.length ? <WorkflowGroup family="filter" iconRows>
          {staffList.map(staff => <WorkflowRow key={staff.doctor_id} icon={UserRound} label={staff.name}
            detail={staff.specialization || undefined} trailingValue={draft.doctor_id === staff.doctor_id ? <Check size={16} aria-label="Selected"/> : undefined}
            directAction disabled={locked} onClick={() => update('doctor_id', staff.doctor_id)}/>)}
        </WorkflowGroup> : <p className="px-2 text-sm text-muted-foreground">No clinicians are available at this facility.</p>}
      </>}
      {stage === 'date' && <WorkflowInput label="Date" id="schedule-date" type="date" focusOnEntry
        min={window.min} max={window.max} value={draft.date} onChange={event => update('date', event.target.value)} disabled={locked} />}
      {stage === 'timing' && <>
        <WorkflowGroup family="filter" iconRows>
          {types.map(type => <WorkflowRow key={type.key} icon={type.icon} tone={type.tone} label={type.label}
            trailingValue={draft.shift_type === type.key ? <Check size={16} aria-label="Selected"/> : undefined}
            directAction disabled={locked} onClick={() => update('shift_type', type.key)} />)}
        </WorkflowGroup>
        <WorkflowGroup family="field">
          <WorkflowInput label="Start time" id="schedule-start" type="time" step="900" grouped focusOnEntry
            value={draft.start_time} onChange={event => update('start_time', event.target.value)} disabled={locked} />
          <WorkflowInput label="End time" id="schedule-end" type="time" step="900" grouped
            value={draft.end_time} onChange={event => update('end_time', event.target.value)} disabled={locked} />
        </WorkflowGroup>
        <p className="px-2 text-xs text-muted-foreground">Facility-local time ({selectedFacility?.timezone || 'not set'}). Use 15-minute intervals.</p>
      </>}
      {stage === 'booking' && <WorkflowGroup family="filter" iconRows>
        {[true, false].map(value => <WorkflowRow key={String(value)} icon={CalendarDays} tone={value ? 'success' : 'muted'}
          label={value ? 'Available for patient booking' : 'Unavailable for patient booking'}
          trailingValue={draft.is_available === value ? <Check size={16} aria-label="Selected"/> : undefined}
          directAction disabled={locked} onClick={() => update('is_available', value)}/>)}
      </WorkflowGroup>}
      {isReview && <>
        {summary}
        <p className="px-2 text-xs text-muted-foreground">All times are in {selectedFacility?.timezone || 'the facility timezone'}.</p>
        {isEdit && !changed && <WorkflowGroup family="field">
          <WorkflowRow icon={Trash2} tone="danger" label="Remove shift" disabled={locked}
            onClick={() => { controller.setDeleteCandidate(controller.selectedSchedule); cancelForm(); }}/>
        </WorkflowGroup>}
      </>}
      {!canMutate && <p role="status" className="px-2 text-xs text-muted-foreground">Schedule changes are not available right now.</p>}
      {(attempted ? (isReview ? Object.values(errors) : currentErrors) : []).map(message => <ErrorText key={message}>{message}</ErrorText>)}
      {isReview && Object.entries(formErrors || {}).filter(([key, message]) => errors[key] !== message).map(([key, message]) =>
        <ErrorText key={key}>{message}</ErrorText>)}
    </div>
    {(!isReview || !isEdit || changed) && <WorkflowActions>
      <WorkflowPrimary onClick={isReview ? confirm : proceed} disabled={locked || (isReview ? Object.keys(errors).length > 0 : currentErrors.length > 0)}>
        {busy ? 'Saving…' : isReview ? isEdit ? 'Update shift' : 'Add shift' : returnToReview ? 'Review changes' : 'Continue'}
      </WorkflowPrimary>
    </WorkflowActions>}
  </form>;
};
