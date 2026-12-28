import React,{useState} from 'react';
import { useLiveEvidenceScope, LiveEvidenceUpload } from '../../common/LiveEvidenceUpload';
import { Activity, Building2, Clock, CreditCard, FileText, Hash, Layers, Mail, MapPin, Percent, Phone, ShieldCheck, Wallet } from 'lucide-react';
import { useVerificationEvidence, VerificationEvidenceDocuments } from '../../common/VerificationEvidenceDocuments';
import { ROW_IDENTITY_TONES } from '../../mobile/canon/GroupedList';
import { WorkflowGroup, WorkflowRow } from '../../modals/hospital/HospitalWorkflowLayout';
import { CopilotActionButton, createOrganizationReadinessRequest } from '../../../features/copilot';
import { formatOrganizationDate, formatOrganizationType, formatOrganizationWalletForRow, getOrganizationIdentity, getOrganizationProvenanceMeta, getOrganizationVerificationMeta } from './organizationPageModel';

const value = (input) => input == null || String(input).trim() === '' ? null : String(input);
export const organizationDetailLabels = { profile: 'Registry profile', verification: 'Verification', finance: 'Financial readiness', history: 'Record information' };
const Fact = ({label, detail, icon, copy=false, ...rest}) => detail == null || detail === '' ? null : <WorkflowRow {...rest} icon={icon} label={label} detail={detail} valueOnRight copyValue={copy?detail:undefined}/>;

export const OrganizationIdentityCard = ({organization}) => {
  const identity=getOrganizationIdentity(organization);
  const verification=getOrganizationVerificationMeta(organization);
  const Icon=identity.icon;
  const Marker=verification.icon;
  return <div data-organization-identity className="flex min-w-0 items-center gap-3 pb-2 pt-1">
    <span className={`relative identity-orb flex h-14 w-14 shrink-0 items-center justify-center rounded-pill ${ROW_IDENTITY_TONES[identity.tone]}`}>
      <Icon className="h-6 w-6" aria-hidden="true"/>
      <span title={verification.label} className={`absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-pill identity-orb-marker ${verification.tone}`}><Marker size={13} aria-hidden="true"/></span>
    </span>
    <div className="min-w-0 flex-1">
      <p className="text-xs font-medium text-muted-foreground">Organization · {formatOrganizationType(organization.organization_type)}</p>
      <h2 className="mt-1 text-lg font-semibold leading-tight text-foreground [overflow-wrap:anywhere]">{organization.name||'Unnamed organization'}</h2>
      <p className="mt-1 text-xs text-muted-foreground">{verification.label}</p>
    </div>
  </div>;
};

export const OrganizationOverview = ({ organization, onOpenSection, onBeforeCopilot }) => {
  const identity = getOrganizationIdentity(organization);
  const typeValue = formatOrganizationType(organization.organization_type);
  const verificationMeta = getOrganizationVerificationMeta(organization);
  const provenance = getOrganizationProvenanceMeta(organization);
  const walletValue = formatOrganizationWalletForRow(organization);
  const locationValue = organization.city || organization.address || 'Not reported';
  const copilotRequest = createOrganizationReadinessRequest({organization,verificationLabel:verificationMeta.label,typeValue,walletValue,locationValue});
  return <div className="space-y-3" data-organization-first-paint>
    <WorkflowGroup iconRows family="action">
      <WorkflowRow {...identity} label={organizationDetailLabels.profile} detail={null} valueOnRight onClick={()=>onOpenSection('profile')}/>
      <WorkflowRow icon={ShieldCheck} tone={verificationMeta.key==='approved'?'success':verificationMeta.key==='pending'?'warning':'muted'} label={organizationDetailLabels.verification} detail={verificationMeta.label} valueOnRight onClick={()=>onOpenSection('verification')}/>
      <WorkflowRow icon={Wallet} label={organizationDetailLabels.finance} detail={walletValue} valueOnRight onClick={()=>onOpenSection('finance')}/>
      <WorkflowRow icon={Clock} label={organizationDetailLabels.history} detail={organization.created_at?formatOrganizationDate(organization.created_at):null} valueOnRight onClick={()=>onOpenSection('history')}/>
    </WorkflowGroup>
    {provenance.demo && <p className="px-2 text-xs text-muted-foreground">Demo coverage · simulated financial data</p>}
    <CopilotActionButton compact label="Check readiness" request={copilotRequest} onBeforeOpen={onBeforeCopilot}/>
  </div>;
};

export const OrganizationSection = ({ organization, section, privateFields=false }) => {
  const liveEvidence=useLiveEvidenceScope(organization.id,section==='verification');
  const [upload,setUpload]=useState(false);
  const evidence=useVerificationEvidence({organizationId:section==='verification'?organization.id:null});
  const verification = getOrganizationVerificationMeta(organization);
  const provenance = getOrganizationProvenanceMeta(organization);
  const identifier = organization.display_id || organization.id;
  if(upload&&section==='verification'&&liveEvidence)return <LiveEvidenceUpload scope={liveEvidence} onClose={()=>setUpload(false)} onReceipt={evidence.retry}/>;
  return <div className="space-y-3 pb-2" data-organization-section={section}>
    {section==='profile' && <WorkflowGroup iconRows family="record">
      <Fact label="Name" detail={organization.name} icon={Building2}/>
      <Fact label="Type" detail={formatOrganizationType(organization.organization_type)} icon={Building2}/>
      <Fact label="Contact email" detail={value(organization.contact_email)} icon={Mail} copy/>
      {privateFields && <Fact label="Contact phone" detail={value(organization.contact_phone)} icon={Phone} copy/>}
      <Fact label="Registration number" detail={value(organization.registration_number)} icon={FileText}/>
      <Fact label="Address" detail={value(organization.address)} icon={MapPin}/>
      <Fact label="City" detail={value(organization.city)} icon={MapPin}/>
      <Fact label="State" detail={value(organization.state)} icon={MapPin}/>
    </WorkflowGroup>}
    {section==='verification' && <><WorkflowGroup iconRows family="record">
      <Fact label="Verification" detail={verification.label} icon={ShieldCheck}/>
      <Fact label="Registry status" detail={organization.is_active==null?'Unknown':organization.is_active?'Active':'Inactive'} icon={Activity}/>
      <Fact label="Verified" detail={organization.verified_at?formatOrganizationDate(organization.verified_at):null} icon={Clock}/>
      <Fact label="Review note" detail={value(organization.rejection_reason)} icon={FileText}/>
      <Fact label="Data" detail={provenance.label} icon={Layers}/>
    </WorkflowGroup>
    <VerificationEvidenceDocuments organizationId={organization.id} model={evidence} onAddEvidence={liveEvidence?()=>setUpload(true):undefined}/>
    </>}
    {section==='finance' && <WorkflowGroup iconRows family="record">
      <Fact label="Wallet" detail={formatOrganizationWalletForRow(organization)} icon={Wallet}/>
      <Fact label="Stripe" detail={organization.stripe_account_id?'Connected account':'Not connected'} icon={CreditCard}/>
      {privateFields && <Fact label="Stripe account ID" detail={value(organization.stripe_account_id)} icon={CreditCard} copy/>}
      <Fact label="Fee tier" detail={value(organization.fee_tier)?.replace(/_/g,' ')} icon={Layers}/>
      <Fact label="Configured fee" detail={organization.ivisit_fee_percentage==null||organization.ivisit_fee_percentage===''?null:`${organization.ivisit_fee_percentage}%`} icon={Percent}/>
      <Fact label="Wallet updated" detail={organization.wallet_updated_at?formatOrganizationDate(organization.wallet_updated_at):null} icon={Clock}/>
    </WorkflowGroup>}
    {section==='history' && <WorkflowGroup iconRows family="record">
      <Fact label="Organization ID" detail={identifier} icon={Hash} copy/>
      <Fact label="Created" detail={organization.created_at?formatOrganizationDate(organization.created_at):'Not reported'} icon={Clock}/>
      <Fact label="Updated" detail={organization.updated_at?formatOrganizationDate(organization.updated_at):null} icon={Clock}/>
      <Fact label="Data" detail={provenance.label} icon={Layers}/>
    </WorkflowGroup>}
  </div>;
};
