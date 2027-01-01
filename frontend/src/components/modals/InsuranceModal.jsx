"use client";

import {CopilotActionButton} from '../../features/copilot';
import {createInsuranceRecordRequest} from '../../features/copilot/finalDomainRequests';
import React, { useEffect, useState } from 'react';
import { MobileDetailSheet } from '../mobile/MobileDetailSheet';
import { WorkflowSheetHeader } from '../mobile/canon/WorkflowSheetNavigation';
import { GroupPanel, MetricRow } from '../mobile/canon/GroupedList';
import { WorkflowGroup, WorkflowRow } from './hospital/HospitalWorkflowLayout';
import { FinanceRecordOverview } from './FinanceRecordOverview';
import {
  AlertTriangle,
  Building,
  Calendar,
  CheckCircle,
  CreditCard,
  FileImage,
  FileText,
  ReceiptText,
  Shield,
  Check, X, Percent,
} from 'lucide-react';
import {
  EMPTY_INSURANCE_BILLING_REFERENCES,
  getInsuranceBillingOutcomes,
  resolveInsuranceBillingReferences,
} from '../../services/insuranceService';
import { resolveVital } from '../../constants/vitalTracks';
import { CopyChip } from '../console/primitives';
import { formatInsuranceLinkedPayment, formatInsuranceCoverage, formatInsuranceDate } from '../pages/insurance/insurancePageModel';

const formatText = (value, fallback = 'Not set') => {
  const text = String(value || '').trim();
  if (!text) return fallback;
  return text.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
};

const formatRaw = (value, fallback = 'Not set') => {
  const text = String(value || '').trim();
  return text || fallback;
};

const formatDate = formatInsuranceDate;

const formatMoney = (value) => {
  if (value === null || value === undefined || String(value).trim() === '') return 'Not set';
  const number = Number(value);
  return Number.isFinite(number) ? `$${number.toLocaleString()}` : 'Not set';
};

const formatPercentage = (value) => {
  if (value === null || value === undefined || value === '') return 'Not recorded';
  const numericValue = Number(value);
  return Number.isFinite(numericValue) ? `${numericValue.toLocaleString()}%` : 'Not recorded';
};

const shortenUuid = (value) => {
  const text = String(value || '').trim();
  return text.length > 12 ? `${text.slice(0, 8)}...` : text;
};

export const InsuranceModal = ({isOpen, policy, mode, onClose, canRead = false}) => {
  const viewMode = canRead && mode === 'view' && Boolean(policy?.id);
  const title = viewMode ? 'Policy details' : 'Policy changes unavailable';
  return <MobileDetailSheet isOpen={isOpen} onClose={() => onClose(false)} title={title}
    workflowActive onWorkflowClose={() => onClose(false)}
    workflow={viewMode && isOpen ? <InsuranceRecordWorkflow key={policy.id} policy={policy} onClose={onClose}/> :
      <><WorkflowSheetHeader title={title}/><Notice icon={AlertTriangle} tone="warning" title="Unavailable" text="Policy changes are not available here. Open an authorized policy from the list to review its record."/></>}/>;
};

export const InsuranceRecordWorkflow = ({policy, onClose}) => {
  const [step,setStep] = useState(null);
  const policyVital = resolveVital('insurance', policy?.status || 'unknown');
  const status = policyVital?.pill?.label || formatText(policy?.status || 'unknown', 'Unknown');
  const verification=policy.verified===true?'Verified':policy.verified===false?'Not verified':'Unknown';
  const tone=({active:'success',pending:'active',expired:'warning'})[String(policy.status).toLowerCase()] || 'muted';
  const heading=step ? ({details:'View details',member:'Member and provider',coverage:'Coverage',activity:'Review state',billing:'Billing outcomes',card:'Insurance card'})[step] : 'Policy details';
  const plan=formatText(policy.policy_type || policy.coverage_type || policy.plan_type);
  return <div className="space-y-4 pb-5 min-w-0" data-insurance-workflow-stage={step || 'summary'}>
    <WorkflowSheetHeader title={heading} onBack={step ? ()=>setStep(step==='details'?null:'details') : undefined}/>
    {!step && <>
      <FinanceRecordOverview kind="insurance" icon={Shield} name={formatRaw(policy.policy_holder_name,'Unnamed holder')} context={formatRaw(policy.provider_name,'Unknown provider')}
        tone={tone} state={{label:status,className:policyVital?.pill?.className}}
        marker={policy.verified==null?null:{label:verification,icon:policy.verified?<Check size={15}/>:<X size={15}/>,className:policy.verified?'text-emerald-700 dark:text-emerald-200':'text-muted-foreground'}}>
        {policy.is_default === true && <span className="rounded-pill bg-sky-500/10 px-2.5 py-1 text-[11px] font-semibold text-sky-700 dark:text-sky-200">Default policy</span>}
      </FinanceRecordOverview>
      <WorkflowGroup iconRows family="metric">
        <WorkflowRow icon={Percent} label="Coverage percentage" detail={formatInsuranceCoverage(policy) || 'Not recorded'} valueOnRight/>
        <WorkflowRow icon={Calendar} label="Expires" detail={formatDate(policy.end_date)} valueOnRight/>
      </WorkflowGroup>
      <WorkflowGroup family="action" iconRows>
        <WorkflowRow icon={FileText} label="View details" onClick={()=>setStep('details')}/>
      </WorkflowGroup>
      <CopilotActionButton compact label="Explain this policy" request={createInsuranceRecordRequest({policy})} onBeforeOpen={onClose}/>
    </>}
    {step==='details' && <>
      <WorkflowGroup iconRows family="action">
        <WorkflowRow icon={Building} label="Member and provider" onClick={()=>setStep('member')}/>
        <WorkflowRow icon={Shield} label="Coverage" onClick={()=>setStep('coverage')}/>
        <WorkflowRow icon={CheckCircle} label="Review state" onClick={()=>setStep('activity')}/>
        <WorkflowRow icon={ReceiptText} label="Billing outcomes" onClick={()=>setStep('billing')}/>
        <WorkflowRow icon={FileImage} label="Insurance card" onClick={()=>setStep('card')}/>
      </WorkflowGroup>
      <p className="px-2 text-xs text-muted-foreground">Policy changes are not available here.</p>
    </>}
    {step==='member' && <WorkflowGroup family="metric" iconRows>
      <WorkflowRow label="Policy holder" detail={formatRaw(policy.policy_holder_name)} valueOnRight/>
      <WorkflowRow label="Provider" detail={formatRaw(policy.provider_name)} valueOnRight/>
      <WorkflowRow label="Policy number" detail={formatRaw(policy.policy_number)} valueOnRight/>
      <WorkflowRow label="Group number" detail={formatRaw(policy.group_number)} valueOnRight/>
    </WorkflowGroup>}
    {step==='coverage' && <WorkflowGroup family="metric">
      <Field label="Plan type" value={plan}/>
      <Field label="Coverage percentage" value={formatInsuranceCoverage(policy) || 'Not recorded'}/>
      <Field label="Start date" value={formatDate(policy.start_date)}/>
      <Field label="End date" value={formatDate(policy.end_date)}/>
      <Field label="Linked payment" value={formatInsuranceLinkedPayment(policy.linked_payment_method)}/>
    </WorkflowGroup>}
    {step==='activity' && <WorkflowGroup family="metric">
      <Field label="Status" value={status}/>
      <Field label="Verification" value={verification}/>
      <Field label="Created" value={formatDate(policy.created_at)}/>
      <Field label="Updated" value={formatDate(policy.updated_at)}/>
    </WorkflowGroup>}
    {step==='billing' && <InsuranceBillingDetails key={policy.id} policy={policy}/>}
    {step==='card' && <WorkflowGroup family="metric">
      <CardImage label="Front" src={policy.front_image_url}/>
      <CardImage label="Back" src={policy.back_image_url}/>
    </WorkflowGroup>}
  </div>;
};

const InsuranceBillingDetails = ({policy}) => {
  const [billingOutcomes, setBillingOutcomes] = useState([]);
  const [billingReferences, setBillingReferences] = useState(EMPTY_INSURANCE_BILLING_REFERENCES);
  const [billingLoading, setBillingLoading] = useState(true);
  const [billingError, setBillingError] = useState(null);
  useEffect(() => {
    if (!policy?.id) {
      setBillingOutcomes([]);
      setBillingReferences(EMPTY_INSURANCE_BILLING_REFERENCES);
      setBillingError(null);
      setBillingLoading(false);
      return undefined;
    }

    let isActive = true;
    const fetchBillingOutcomes = async () => {
      try {
        setBillingLoading(true);
        setBillingError(null);
        setBillingReferences(EMPTY_INSURANCE_BILLING_REFERENCES);
        const page = await getInsuranceBillingOutcomes({
          policyId: policy.id,
          limit: 5,
          sortKey: 'created_at',
          sortDirection: 'desc',
          quiet: true,
        });

        if (!isActive) return;
        if (page.denied) {
          setBillingOutcomes([]);
          setBillingError('Billing outcomes are unavailable for this role.');
          return;
        }
        if (page.failed) {
          setBillingError('Billing outcomes could not load.');
          return;
        }

        const outcomes = page.data || [];
        setBillingOutcomes(outcomes);

        // Read-only label resolution runs AFTER the billing window lands; an
        // unresolved reference keeps the truncated UUID fallback below.
        const references = await resolveInsuranceBillingReferences(outcomes);
        if (!isActive) return;
        setBillingReferences(references);
      } catch {
        if (!isActive) return;
        setBillingOutcomes([]);
        setBillingError('Billing outcomes could not load.');
      } finally {
        if (isActive) setBillingLoading(false);
      }
    };

    fetchBillingOutcomes();

    return () => {
      isActive = false;
    };
  }, [policy?.id]);

  return <BillingOutcomeSection outcomes={billingOutcomes} references={billingReferences} loading={billingLoading} error={billingError}/>;
};

const Section = ({ title, children }) => (
  <GroupPanel label={title} count={null} family="metric">{children}</GroupPanel>
);

const BillingOutcomeSection = ({ outcomes, references, loading, error }) => (
  <Section icon={<ReceiptText />} title="Billing outcomes">
    <div className="md:col-span-2 space-y-3">
      {loading && (
        <div className="rounded-inner bg-background/45 p-3 text-sm text-muted-foreground">
          Loading billing outcomes
        </div>
      )}

      {!loading && error && (
        <div className="rounded-inner bg-background/45 p-3 text-sm text-muted-foreground">
          {error}
        </div>
      )}

      {!loading && !error && outcomes.length === 0 && (
        <div className="rounded-inner bg-background/45 p-3 text-sm text-muted-foreground">
          No billing outcomes are linked to this policy yet.
        </div>
      )}

      {!loading && !error && outcomes.map((outcome) => (
        <div key={outcome.id} className="rounded-inner surface-group p-3">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold text-foreground">
                {outcome.claim_number || `Claim ${String(outcome.id || '').slice(0, 8)}`}
              </div>
              <div className="text-xs text-muted-foreground">
                Billed {formatDate(outcome.billing_date || outcome.created_at)}
              </div>
            </div>
            <span className={`inline-flex shrink-0 items-center rounded-pill px-3 py-1 text-xs font-semibold ${getBillingStatusClass(outcome.status)}`}>
              {formatText(outcome.status)}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2 md:grid-cols-3">
            <Field label="Total" value={formatMoney(outcome.total_amount)} />
            <Field label="Insurance" value={formatMoney(outcome.insurance_amount)} />
            <Field label="Patient" value={formatMoney(outcome.user_amount)} />
          </div>

          <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-2">
            <Field label="Applied coverage" value={formatPercentage(outcome.coverage_percentage)} />
            <Field label="Paid date" value={formatDate(outcome.paid_date)} />
          </div>

          <div className="mt-2 grid grid-cols-1 gap-2 md:grid-cols-3">
            <ReferenceField
              label="Member"
              id={outcome.user_id}
              resolvedLabel={references?.memberNamesById?.[outcome.user_id]}
              missingText="Not recorded"
              copyLabel="Copy member ID"
            />
            <ReferenceField
              label="Request"
              id={outcome.emergency_request_id}
              resolvedLabel={references?.requestDisplayIdsById?.[outcome.emergency_request_id]}
              missingText="Not linked"
              copyLabel="Copy request ID"
              mono
            />
            <ReferenceField
              label="Hospital"
              id={outcome.hospital_id}
              resolvedLabel={references?.hospitalNamesById?.[outcome.hospital_id]}
              missingText="Not linked"
              copyLabel="Copy hospital ID"
            />
          </div>
        </div>
      ))}
    </div>
  </Section>
);

const getBillingStatusClass = (status) => {
  switch (String(status || '').toLowerCase()) {
    case 'paid':
      return 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-200';
    case 'approved':
      return 'bg-sky-500/15 text-sky-700 dark:text-sky-200';
    case 'rejected':
      return 'bg-destructive/10 text-destructive';
    default:
      return 'bg-amber-500/15 text-amber-700 dark:text-amber-200';
  }
};

const Field = ({ label, value, mono = false }) => (
  <MetricRow label={label} value={mono ? <span className="font-mono">{value}</span> : value}/>
);

// Billing reference cell: resolved human label when the batched read-only
// lookup found one, otherwise the truncated UUID with a copy affordance.
// A missing reference renders honest absence -- never a fabricated name.
const ReferenceField = ({ label, id, resolvedLabel, missingText, copyLabel, mono = false }) => {
  if (!id) return <Field label={label} value={missingText} />;
  if (resolvedLabel) return <Field label={label} value={resolvedLabel} mono={mono} />;

  return (
    <div className="rounded-inner surface-group p-3">
      <div className="text-xs font-semibold text-muted-foreground">
        {label}
      </div>
      <div className="mt-1 flex items-center gap-1.5">
        <span className="truncate font-mono text-sm font-medium text-foreground" title={String(id)}>
          {shortenUuid(id)}
        </span>
        <CopyChip value={id} label={copyLabel} />
      </div>
    </div>
  );
};

const CardImage = ({ label, src }) => {
  const hasImageReference = Boolean(String(src || '').trim());

  return (
    <div className="rounded-inner surface-group p-3">
      <div className="mb-2 flex items-center justify-between">
        <div className="text-xs font-semibold text-muted-foreground">
          {label}
        </div>
        <CreditCard className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="flex min-h-24 flex-col items-center justify-center rounded-inner px-4 text-center">
        <FileImage className="mb-2 h-6 w-6 text-muted-foreground" />
        <p className="text-xs font-semibold text-foreground">
          {hasImageReference ? 'Image reference on file' : 'No card image'}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {hasImageReference
            ? 'Preview stays unavailable until the storage path is verified.'
            : 'No stored card reference is available.'}
        </p>
      </div>
    </div>
  );
};

const Notice = ({ icon: Icon, tone, title, text }) => {
  const toneClass = tone === 'warning'
    ? 'bg-amber-500/15 text-amber-700 dark:text-amber-200'
    : 'bg-muted/25 text-muted-foreground';

  return (
    <div className={`rounded-card p-4 ${toneClass}`}>
      <div className="flex gap-3">
        <Icon className="mt-0.5 h-5 w-5 shrink-0" />
        <div>
          <h3 className="text-sm font-semibold text-foreground">{title}</h3>
          <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
        </div>
      </div>
    </div>
  );
};

export default InsuranceModal;
