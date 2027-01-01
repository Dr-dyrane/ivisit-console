import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Building2, Mail, Send, Shield, Stethoscope } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { consoleUserCreationEnabled, createPendingConsoleUser } from '../../services/consoleUserActivation';
import { getOrganizationOptions } from '../../services/organizationsService';
import { Input } from '../ui/input';
import { MobileDetailSheet } from '../mobile/MobileDetailSheet';
import { WorkflowHeading, WorkflowField, WorkflowGroup, WorkflowRow, WorkflowProgress, WorkflowPrimary, WorkflowBack, workflowFieldControlClass } from './hospital/HospitalWorkflowLayout';

const PROVIDER_TYPES = [
  { value: 'doctor', label: 'Doctor' },
  { value: 'driver', label: 'Driver' },
  { value: 'paramedic', label: 'Paramedic' },
  { value: 'ambulance_service', label: 'Ambulance service' },
  { value: 'pharmacy', label: 'Pharmacy' },
  { value: 'clinic', label: 'Clinic' },
];

const readFunctionError = async (error) => {
  try {
    const body = await error?.context?.clone?.().json();
    if (body?.outcome === 'review_required') return { review: true, emailQueued: body?.delivery?.emailQueued === true };
    // Explicit validation/authorization failures occur before invitation begins.
    const safeErrors = ['Invalid request.', 'Email or role is invalid.', 'Choose a provider type.',
      'Organization is required.', 'This role requires platform administrator approval.',
      'Organization is invalid.', 'Administrator access required.', 'Authentication required.',
      'Invitation delivery is not configured.', 'Method not allowed.'];
    if (safeErrors.includes(body?.error)) return { review: false, message: body.error };
  } catch {
    // Missing response is not evidence that the email or assignment failed.
  }
  return { review: true };
};

export const InviteUserModal = ({ isOpen, onClose, onInvited, onAddUser, preset, embedded = false, onBusy, onSettlement, create = false }) => {
  const { isAdmin, isOrgAdmin, orgId, isIsolatedDemo } = useAuth();
  const createMode = create && consoleUserCreationEnabled && !isIsolatedDemo;
  const title = createMode ? 'Create user' : 'Invite user';
  const submitLock = useRef(false);
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('viewer');
  const [providerType, setProviderType] = useState('');
  const [organizationId, setOrganizationId] = useState('');
  const [organizations, setOrganizations] = useState([]);
  const [loadingOrganizations, setLoadingOrganizations] = useState(false);
  const [loading, setLoading] = useState(false);
  const [outcome, setOutcome] = useState(null);
  const [formError, setFormError] = useState('');

  const platformAdmin = isAdmin();
  const organizationAdmin = isOrgAdmin();
  const resolvedOrganizationId = organizationAdmin ? orgId : organizationId;
  const roleOptions = useMemo(() => (
    platformAdmin
      ? [
          { value: 'viewer', label: 'Viewer' },
          { value: 'provider', label: 'Provider' },
          { value: 'dispatcher', label: 'Dispatcher' },
          { value: 'org_admin', label: 'Organization admin' },
          { value: 'sponsor', label: 'Sponsor' },
        ]
      : [
          { value: 'viewer', label: 'Viewer' },
          { value: 'provider', label: 'Provider' },
          { value: 'dispatcher', label: 'Dispatcher' },
        ]
  ), [platformAdmin]);

  useEffect(() => {
    if (!isOpen) return;
    setStep(0);
    setEmail('');
    setRole(preset === 'driver' ? 'provider' : 'viewer');
    setProviderType(preset === 'driver' ? 'driver' : '');
    setOutcome(null);
    setOrganizationId('');
    setFormError('');
  }, [isOpen, preset]);

  useEffect(() => {
    if (!isOpen || !platformAdmin) return undefined;
    let active = true;
    setLoadingOrganizations(true);
    getOrganizationOptions({ limit: 200 })
      .then((items) => {
        if (active) setOrganizations(items);
      })
      .catch((error) => {
        if (active) {
          setOrganizations([]);
          setFormError(error.message || 'Organizations are unavailable right now.');
        }
      })
      .finally(() => {
        if (active) setLoadingOrganizations(false);
      });
    return () => {
      active = false;
    };
  }, [isOpen, platformAdmin]);

  const handleInvite = async (event) => {
    event.preventDefault();
    if (loading || submitLock.current || (create && !createMode) || (!platformAdmin && !organizationAdmin)) return;
    setFormError('');

    if (!roleOptions.some(option => option.value === role) || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError('Check the email and access role.');
      return;
    }
    if (!resolvedOrganizationId) {
      setFormError('Choose an organization.');
      return;
    }
    if (role === 'provider' && !PROVIDER_TYPES.some(option => option.value === providerType)) {
      setFormError('Choose a provider type.');
      return;
    }

    if (isIsolatedDemo) {
      setOutcome('demo');
      onSettlement?.('rehearsed');
      return;
    }

    submitLock.current = true;
    setLoading(true);
    onBusy?.(true);
    const requireReview = (emailQueued = false) => {
      setFormError(emailQueued ? 'Invitation queued. Access could not be verified. Check Users before sending again.'
        : 'Delivery or access could not be verified. Check Users before sending again.');
      setOutcome('review');
      onSettlement?.('uncertain');
    };
    try {
      const body = {
          email: email.trim().toLowerCase(),
          role,
          provider_type: role === 'provider' ? providerType : null,
          organization_id: resolvedOrganizationId,
      };
      if (createMode) {
        await createPendingConsoleUser(body);
        setOutcome('created');
        return;
      }
      const { data, error } = await supabase.functions.invoke('invite-user', { body });

      if (error) {
        const result = await readFunctionError(error);
        if (result.review) { requireReview(result.emailQueued); return; }
        setFormError(result.message);
        return;
      }
      if (
        data?.success !== true
        || data?.delivery?.emailQueued !== true
        || data?.delivery?.roleGranted !== true
        || data?.delivery?.organizationLinked !== true
      ) {
        requireReview(data?.delivery?.emailQueued === true);
        return;
      }

      toast.success('Invitation sent');
      try { await onInvited?.(); } catch { /* Confirmed delivery is independent of list refresh. */ }
      if (embedded) {
        setOutcome('sent');
        onSettlement?.('confirmed');
      } else onClose();
    } catch (error) {
      if (createMode) setFormError(error.message || 'The account could not be created. Try again.');
      else requireReview();
    } finally {
      submitLock.current = false;
      setLoading(false);
      onBusy?.(false);
    }
  };

  const steps = ['email','role',...(role==='provider'?['provider']:[]),...(platformAdmin?['organization']:[]),'review'];
  const current=steps[Math.min(step,steps.length-1)];
  const valid = current==='email'?/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()):current==='role'?roleOptions.some(r=>r.value===role):current==='provider'?Boolean(providerType):current==='organization'?Boolean(organizationId):Boolean(resolvedOrganizationId);
  const select=(id,value,change,items)=> <select id={id} autoFocus className={`${workflowFieldControlClass} w-full text-base`} value={value} onChange={e=>change(e.target.value)} disabled={loading} required><option value="" disabled>Select an option</option>{items.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>;
  const advance=event=>{event.preventDefault();if(!valid||loading||(!platformAdmin&&!organizationAdmin))return;if(current==='review') return handleInvite(event);setStep(i=>i+1);};
  const workflow=outcome ? <div className="space-y-3">
    <WorkflowHeading title={outcome === 'demo' ? 'Demo review complete' : outcome === 'created' ? 'Pending verification' : outcome === 'review' ? 'Check invitation' : 'Invitation sent'}/>
    <p role="status" className="text-sm text-muted-foreground">{outcome === 'demo' ? 'No invitation was sent. No account or access was created.' : outcome === 'created' ? 'No invitation was sent. The recipient can request a verification link from the sign-in screen. They cannot access the Console until verified.' : outcome === 'review' ? formError : 'The invitation was sent. The recipient still needs to accept and complete any required verification.'}</p>
    <WorkflowPrimary type="button" onClick={onClose}>Done</WorkflowPrimary>
  </div> : <form onSubmit={advance} className="min-w-0 space-y-3" data-invite-stage={current}>
    <WorkflowHeading title={title} onBack={step>0?()=>setStep(i=>i-1):undefined} backDisabled={loading}/>
    <WorkflowProgress step={step+1} total={steps.length} variant="donut"/>
    {current==='email'&&<WorkflowField label="Email address" htmlFor="invite-email"><Input id="invite-email" type="email" key="email" autoFocus value={email} onChange={e=>setEmail(e.target.value)} placeholder="colleague@organization.com" className={workflowFieldControlClass} required/></WorkflowField>}
    {current==='role'&&<WorkflowField label="Access role" htmlFor="invite-role">{select('invite-role',role,setRole,roleOptions)}</WorkflowField>}
    {current==='provider'&&<WorkflowField label="Provider type" htmlFor="invite-provider">{select('invite-provider',providerType,setProviderType,PROVIDER_TYPES)}</WorkflowField>}
    {current==='organization'&&<WorkflowField label="Organization" htmlFor="invite-org">{loadingOrganizations?<p role="status" className="text-sm text-muted-foreground">Loading organizations…</p>:select('invite-org',organizationId,setOrganizationId,organizations.map(o=>({value:o.id,label:o.name})))}</WorkflowField>}
    {current==='review'&&<WorkflowGroup iconRows family="field"><WorkflowRow icon={Mail} label="Email" detail={email} valueOnRight/><WorkflowRow icon={Shield} label="Role" detail={roleOptions.find(o=>o.value===role)?.label} valueOnRight/>{role==='provider'&&<WorkflowRow icon={Stethoscope} label="Provider type" detail={PROVIDER_TYPES.find(o=>o.value===providerType)?.label} valueOnRight/>}<WorkflowRow icon={Building2} label="Organization" detail={platformAdmin?organizations.find(o=>o.id===organizationId)?.name:'Your organization'} valueOnRight/></WorkflowGroup>}
    {current==='review'&&createMode&&<p className="text-sm text-muted-foreground">No invitation will be sent. The recipient can verify their email at first sign-in.</p>}
    {current==='review'&&isIsolatedDemo&&<p className="text-sm text-muted-foreground">Practice only. No email or account changes.</p>}
    {formError&&<p role="alert" className="rounded-inner bg-destructive/10 px-3 py-2 text-sm text-destructive">{formError}</p>}
    <WorkflowPrimary type="submit" disabled={!valid||loading||(!platformAdmin&&!organizationAdmin)} aria-busy={loading}>{loading?(createMode?'Creating…':'Sending…'):current==='review'?createMode?'Create user':isIsolatedDemo?'Confirm demo review':<><Send className="h-4 w-4"/> Send invitation</>:'Continue'}</WorkflowPrimary>
    {isIsolatedDemo && onAddUser && current === 'email' && !email && (
      <WorkflowBack onClick={onAddUser}>Add user without inviting</WorkflowBack>
    )}
  </form>;
  if (embedded) return <section aria-label="Invite staff with Ivi" aria-busy={loading} className="space-y-3">
    {workflow}
    {!outcome && <WorkflowBack onClick={onClose} disabled={loading}>Cancel invitation</WorkflowBack>}
  </section>;
  return <MobileDetailSheet isOpen={isOpen} onClose={onClose} title={title} workflowActive workflowCloseDisabled={loading} onWorkflowClose={onClose} workflow={workflow}/>;
};
