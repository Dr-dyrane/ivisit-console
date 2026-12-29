import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Building2, Mail, UserRound, Users } from 'lucide-react';
import { intendedRoleOptions, providerTypeOptions, validPendingEmail } from '../../../demo/userRoster';
import { MobileDetailSheet } from '../../mobile/MobileDetailSheet';
import { useWorkflowSheetNavigation } from '../../mobile/canon/WorkflowSheetNavigation';
import {
  WorkflowBack, WorkflowField, WorkflowGroup, WorkflowHeading, WorkflowInput,
  WorkflowPrimary, WorkflowProgress, WorkflowRow, workflowFieldControlClass,
} from '../../modals/hospital/HospitalWorkflowLayout';

const labelFor = (options, value) => options.find(item => item.value === value)?.label;
const steps = ['identity', 'role', 'review'];

function Choice({ id, label, value, onChange, options }) {
  return <WorkflowField label={label} htmlFor={id}>
    <select id={id} className={`${workflowFieldControlClass} w-full text-base`}
      value={value} onChange={onChange} required>
      <option disabled value="">Choose an option</option>
      {options.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
    </select>
  </WorkflowField>;
}

export function usePendingTrigger(modalMode) {
  const pendingTrigger = useRef(null);
  useEffect(() => {
    if (modalMode || !pendingTrigger.current) return;
    const trigger = pendingTrigger.current;
    pendingTrigger.current = null;
    if (trigger.isConnected && document.activeElement === document.body) {
      trigger.focus({ preventScroll: true });
    }
  }, [modalMode]);
  return pendingTrigger;
}

function PendingPeople({ roster, adding, preset, onClose, organizationId, embedded, onSettlement }) {
  const navigation = useWorkflowSheetNavigation();
  const organizations = roster.organizations();
  const roles = intendedRoleOptions(roster.platform);
  const [step, setStep] = useState(adding ? 'identity' : 'list');
  const [draft, setDraft] = useState(() => ({
    name: '', email: '', organizationId: organizationId || (roster.platform ? '' : organizations[0]?.id),
    intendedRole: preset === 'driver' ? 'provider' : '',
    providerType: preset === 'driver' ? 'driver' : '',
  }));
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const root = useRef(null);
  const entries = roster.list();
  const saved = entries.find(row => row.id === draft.id);
  const organizationName = id => organizations.find(org => org.id === id)?.name;
  const intent = row => [labelFor(roles, row.intendedRole), labelFor(providerTypeOptions, row.providerType)]
    .filter(Boolean).join(' · ');
  const go = (next, message = '') => {
    setError('');
    setNotice(message);
    setStep(next);
  };
  const change = field => event => {
    setError('');
    setDraft({ ...draft, [field]: event.target.value, ...(field === 'intendedRole' ? { providerType: '' } : {}) });
  };
  useLayoutEffect(() => {
    const node = root.current;
    onSettlement?.(step === 'list' ? 'saved' : null);
    if (embedded) node.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
    else node.closest('[data-workflow-scrollport]')?.scrollTo?.({ top: 0, behavior: 'instant' });
    (node.querySelector('input,select') || node).focus({ preventScroll: true });
  }, [step, embedded, onSettlement]);

  const submit = event => {
    event.preventDefault();
    if (step === 'identity') {
      if (!draft.name.trim()) return setError('Enter a demo name.');
      if (!validPendingEmail(draft.email.trim())) {
        return setError('Use a demo address ending in @example.invalid.');
      }
      setDraft({ ...draft, name: draft.name.trim().replace(/\s+/g, ' '), email: draft.email.trim().toLowerCase() });
      return go('role');
    }
    if (step === 'role') {
      if (!organizationName(draft.organizationId)) return setError('Choose an active organization.');
      if (!draft.intendedRole || (draft.intendedRole === 'provider' && !draft.providerType)) {
        return setError('Complete the intended role.');
      }
      return go('review');
    }
    try {
      if (step === 'remove') {
        roster.remove(draft.id);
        go('list', 'Pending person removed.');
      } else if (step === 'review') {
        roster.save(draft, draft.id);
        go('list', draft.id ? 'Changes saved.' : 'Added to pending people.');
      }
    } catch (failure) {
      if (step === 'review') setStep('identity');
      setError(failure.message);
    }
  };

  const title = {
    list: 'Pending people', identity: draft.id ? 'Edit pending person' : 'Add user',
    role: 'Intended role', review: 'Review details', remove: 'Remove pending person?',
  }[step];
  const back = { identity: draft.id && 'list', role: 'identity', review: 'role', remove: 'identity' }[step];
  const onBack = back ? () => go(back) : undefined;
  const hint = <p className="text-sm text-muted-foreground">Demo only. No account, access or invitation. Reset or reload clears pending people.</p>;
  return <section tabIndex={-1} ref={root} aria-label={title} data-pending-step={step}
    className="min-w-0 space-y-3">
    <WorkflowHeading title={title} onBack={onBack}/>
    {steps.includes(step) && <WorkflowProgress step={steps.indexOf(step)+1} total={steps.length} variant="donut"/>}
    {notice && <p role="status" className="text-sm font-medium">{notice}</p>}
    {step === 'list' ? <>
      {hint}
      {entries.length ? <WorkflowGroup family="record">
        {entries.map(entry => <WorkflowRow key={entry.id}
          label={<span className="break-words">{entry.name}</span>}
          detail={`${intent(entry)} · ${organizationName(entry.organizationId)} · ${entry.email}`}
          onClick={() => { setDraft(entry); go('identity'); }}/>)}
      </WorkflowGroup> : <p className="text-sm">No pending people.</p>}
      <WorkflowPrimary onClick={onClose}>Done</WorkflowPrimary>
    </> : <form noValidate onSubmit={submit} autoComplete="off" className="space-y-3">
      {step === 'identity' && <>
        <WorkflowInput label="Demo name" value={draft.name} onChange={change('name')}
          placeholder="Alex Demo" maxLength={80} focusOnEntry required/>
        <WorkflowInput label="Demo email" value={draft.email} onChange={change('email')}
          placeholder="alex@example.invalid" type="email" maxLength={80} required/>
        {hint}
      </>}
      {step === 'role' && <>
        {roster.platform && !draft.id && !organizationId ?
          <Choice id="pending-org" label="Organization" value={draft.organizationId} onChange={change('organizationId')}
            options={organizations.map(org => ({ value: org.id, label: org.name }))}/> :
          <WorkflowRow icon={Building2} label="Organization" detail={organizationName(draft.organizationId)} valueOnRight/>}
        <Choice id="pending-role" label="Intended role" value={draft.intendedRole} options={roles} onChange={change('intendedRole')}/>
        {draft.intendedRole === 'provider' && <Choice id="pending-type" label="Provider type"
          value={draft.providerType} options={providerTypeOptions} onChange={change('providerType')}/>}
        <p className="text-sm text-muted-foreground">For planning only. This role grants no permissions.</p>
      </>}
      {step === 'review' && <>
        <WorkflowGroup iconRows>
          <WorkflowRow icon={UserRound} label="Name" detail={draft.name}/>
          <WorkflowRow icon={Mail} label="Demo email" detail={draft.email}/>
          <WorkflowRow icon={Building2} label="Organization" detail={organizationName(draft.organizationId)}/>
          <WorkflowRow icon={Users} label="Intended role" detail={intent(draft)} valueOnRight/>
        </WorkflowGroup>
        <p className="text-sm text-muted-foreground">This saves a pending person only. No sign-in, email, clinical record or fleet assignment.</p>
      </>}
      {step === 'remove' && <p className="break-words text-sm">Remove {saved?.name} ({saved?.email}) from pending people at {organizationName(saved?.organizationId)}?</p>}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <WorkflowPrimary key={step} type="submit">{step === 'review' ? draft.id ? 'Save changes' : 'Save pending person'
        : step === 'remove' ? 'Confirm removal' : 'Continue'}</WorkflowPrimary>
      {step === 'identity' && draft.id && <WorkflowBack onClick={() => go('remove')}>Remove person</WorkflowBack>}
      {step === 'remove' && <WorkflowBack onClick={onBack}>Cancel</WorkflowBack>}
      {embedded && !navigation && back && step !== 'remove' && <WorkflowBack onClick={onBack}/>}
      {embedded && <WorkflowBack onClick={onClose}>Close pending people</WorkflowBack>}
    </form>}
  </section>;
}

export function DemoRosterSheet(props) {
  const workflow = <PendingPeople {...props}/>;
  return props.embedded ? workflow : <MobileDetailSheet isOpen onClose={props.onClose} title="Pending people"
    focusedMaterial workflowActive onWorkflowClose={props.onClose} workflow={workflow}/>;
}
