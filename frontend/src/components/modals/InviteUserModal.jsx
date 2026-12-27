import React, { useEffect, useMemo, useState } from 'react';
import { Building2, Mail, Send, Shield, Stethoscope } from 'lucide-react';
import { toast } from 'sonner';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { getOrganizationOptions } from '../../services/organizationsService';
import { Input } from '../ui/input';
import { MobileDetailSheet } from '../mobile/MobileDetailSheet';
import { WorkflowHeading, WorkflowField, WorkflowGroup, WorkflowRow, WorkflowProgress, WorkflowPrimary, workflowFieldControlClass } from './hospital/HospitalWorkflowLayout';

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
    if (body?.error) return body.error;
  } catch {
    // The public message below remains honest without exposing receiver detail.
  }
  return 'The invitation could not be sent. Try again.';
};

export const InviteUserModal = ({ isOpen, onClose, onInvited }) => {
  const { isAdmin, isOrgAdmin, orgId } = useAuth();
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('viewer');
  const [providerType, setProviderType] = useState('');
  const [organizationId, setOrganizationId] = useState('');
  const [organizations, setOrganizations] = useState([]);
  const [loadingOrganizations, setLoadingOrganizations] = useState(false);
  const [loading, setLoading] = useState(false);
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
    setRole('viewer');
    setProviderType('');
    setOrganizationId('');
    setFormError('');
  }, [isOpen]);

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
    if (loading) return;
    setFormError('');

    if (!resolvedOrganizationId) {
      setFormError('Choose an organization.');
      return;
    }
    if (role === 'provider' && !providerType) {
      setFormError('Choose a provider type.');
      return;
    }

    setLoading(true);
    try {
      const { data, error } = await supabase.functions.invoke('invite-user', {
        body: {
          email: email.trim().toLowerCase(),
          role,
          provider_type: role === 'provider' ? providerType : null,
          organization_id: resolvedOrganizationId,
        },
      });

      if (error) throw new Error(await readFunctionError(error));
      if (
        data?.success !== true
        || data?.delivery?.emailQueued !== true
        || data?.delivery?.roleGranted !== true
        || data?.delivery?.organizationLinked !== true
      ) {
        throw new Error(data?.error || 'The invitation could not be verified.');
      }

      toast.success('Invitation sent');
      await onInvited?.();
      onClose();
    } catch (error) {
      setFormError(error.message || 'The invitation could not be sent. Try again.');
    } finally {
      setLoading(false);
    }
  };

  const steps = ['email','role',...(role==='provider'?['provider']:[]),...(platformAdmin?['organization']:[]),'review'];
  const current=steps[Math.min(step,steps.length-1)];
  const valid = current==='email'?/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()):current==='role'?roleOptions.some(r=>r.value===role):current==='provider'?Boolean(providerType):current==='organization'?Boolean(organizationId):Boolean(resolvedOrganizationId);
  const select=(id,value,change,items)=> <select id={id} autoFocus className={`${workflowFieldControlClass} w-full text-base`} value={value} onChange={e=>change(e.target.value)} disabled={loading} required><option value="" disabled>Select an option</option>{items.map(o=><option key={o.value} value={o.value}>{o.label}</option>)}</select>;
  const advance=event=>{event.preventDefault();if(!valid||loading||(!platformAdmin&&!organizationAdmin))return;if(current==='review') return handleInvite(event);setStep(i=>i+1);};
  const workflow=<form onSubmit={advance} className="min-w-0 space-y-3" data-invite-stage={current}>
    <WorkflowHeading title="Invite user" onBack={step>0?()=>setStep(i=>i-1):undefined} backDisabled={loading}/>
    <WorkflowProgress step={step+1} total={steps.length} variant="donut"/>
    {current==='email'&&<WorkflowField label="Email address" htmlFor="invite-email"><Input id="invite-email" type="email" key="email" autoFocus value={email} onChange={e=>setEmail(e.target.value)} placeholder="colleague@organization.com" className={workflowFieldControlClass} required/></WorkflowField>}
    {current==='role'&&<WorkflowField label="Access role" htmlFor="invite-role">{select('invite-role',role,setRole,roleOptions)}</WorkflowField>}
    {current==='provider'&&<WorkflowField label="Provider type" htmlFor="invite-provider">{select('invite-provider',providerType,setProviderType,PROVIDER_TYPES)}</WorkflowField>}
    {current==='organization'&&<WorkflowField label="Organization" htmlFor="invite-org">{loadingOrganizations?<p role="status" className="text-sm text-muted-foreground">Loading organizations…</p>:select('invite-org',organizationId,setOrganizationId,organizations.map(o=>({value:o.id,label:o.name})))}</WorkflowField>}
    {current==='review'&&<WorkflowGroup iconRows family="field"><WorkflowRow icon={Mail} label="Email" detail={email} valueOnRight/><WorkflowRow icon={Shield} label="Role" detail={roleOptions.find(o=>o.value===role)?.label} valueOnRight/>{role==='provider'&&<WorkflowRow icon={Stethoscope} label="Provider type" detail={PROVIDER_TYPES.find(o=>o.value===providerType)?.label} valueOnRight/>}<WorkflowRow icon={Building2} label="Organization" detail={platformAdmin?organizations.find(o=>o.id===organizationId)?.name:'Your organization'} valueOnRight/></WorkflowGroup>}
    {formError&&<p role="alert" className="rounded-inner bg-destructive/10 px-3 py-2 text-sm text-destructive">{formError}</p>}
    <WorkflowPrimary type="submit" disabled={!valid||loading||(!platformAdmin&&!organizationAdmin)} aria-busy={loading}>{loading?'Sending…':current==='review'?<><Send className="h-4 w-4"/> Send invitation</>:'Continue'}</WorkflowPrimary>
  </form>;
  return <MobileDetailSheet isOpen={isOpen} onClose={onClose} title="Invite user" workflowActive workflowCloseDisabled={loading} onWorkflowClose={onClose} workflow={workflow}/>;
};
