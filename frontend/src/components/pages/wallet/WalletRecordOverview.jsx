import React from 'react';
import { Building, Clock, CreditCard, FileText, Hash, Wallet } from 'lucide-react';
import { WorkflowGroup, WorkflowRow } from '../../modals/hospital/HospitalWorkflowLayout';
import { Avatar, AvatarFallback } from '../../ui/avatar';
import { CopilotActionButton } from '../../../features/copilot';
import { createWalletRecordRequest } from '../../../features/copilot/finalDomainRequests';
import { formatDateTime, getPaymentDescription, getPaymentMethod, normalizedValue, titleCase } from './walletPageModel';
import { getPaymentStatusTone, getWalletActivityPresentation } from './walletPresentation';

const hasAmount = value => value != null && String(value).trim() !== '' && Number.isFinite(Number(value));
const currencyKnown = value => /^[A-Z]{3}$/i.test(value || '');

export const walletRecordProjection = ({ item, kind, wallet, formatCurrency }) => {
  const isLedger = kind === 'ledger';
  const type = normalizedValue(item?.transaction_type);
  const status = normalizedValue(item?.status);
  const activity = getWalletActivityPresentation({item,isLedger,walletCurrency:wallet?.currency,formatCurrency});
  const isCredit = activity.isCredit;
  const currency = activity.currency;
  const fee = hasAmount(item?.ivisit_fee_amount) && Number(item.ivisit_fee_amount) >= 0 && currencyKnown(currency)
    ? formatCurrency(item.ivisit_fee_amount, currency) : null;
  const facility = item?.emergency_requests?.hospitals;
  const patient = item?.user_details;
  const patientName = [patient?.first_name, patient?.last_name].filter(Boolean).join(' ');
  const initials = [patient?.first_name?.[0], patient?.last_name?.[0]].filter(Boolean).join('').toUpperCase();
  const stamp = !isLedger && status === 'completed' ? item?.processed_at || item?.updated_at || item?.created_at : item?.created_at;
  const feeEntry = item?.activity_type === 'fee';
  const receiptEntry = item?.activity_type === 'receipt';
  return {
    isLedger, isCredit, icon:activity.icon, orbClass:activity.orbClass, statusLabel: titleCase((isLedger ? type : status) || 'unknown'),
    tone: getPaymentStatusTone({ isPayment: !isLedger, status, isCredit }),
    title: isLedger ? item?.description || 'Transaction' : getPaymentDescription(item),
    amount:activity.label, amountTone:activity.amountTone,
    amountLabel: feeEntry ? 'Recorded iVisit fee' : receiptEntry ? 'Gross patient receipt' : 'Amount',
    receiptEntry, feeEntry,
    grossAmount: feeEntry && hasAmount(item.original_amount) && currencyKnown(currency)
      ? formatCurrency(item.original_amount,currency) : null,
    evidenceBasis: receiptEntry || feeEntry ? (normalizedValue(item?.payment_method) === 'cash'
      ? 'Cash receipt outside wallet; fee shown only if recorded.'
      : 'Gross receipt, not a wallet credit. A recorded fee is withheld from net settlement.') : null,
    timestamp: formatDateTime(stamp), timeLabel: !isLedger && status === 'completed' ? 'Processed' : 'Recorded',
    method: titleCase(getPaymentMethod(item) || 'Unavailable'),
    facilityName: facility?.name || 'Unavailable', facilityAddress: facility?.address || null,
    patientName, initials, patientContact: patient?.phone || patient?.email || null,
    reference: item?.display_id || item?.reference_id || item?.external_reference || item?.source_payment_id || item?.id || null,
    fee,
  };
};

export const WalletRecordOverview = ({ projection: p }) => (
  <div data-wallet-record-summary className="space-y-3">
    <WorkflowGroup iconRows family="metric">
      <WorkflowRow icon={Wallet} label={p.amountLabel} trailingValue={<span className={p.amountTone}>{p.amount}</span>} summary />
      {!p.isLedger && <WorkflowRow icon={CreditCard} label="Method" detail={p.method} valueOnRight summary />}
    </WorkflowGroup>
  </div>
);

export const WalletRecordEvidence = ({ projection: p }) => (
  <div data-wallet-record-evidence className="space-y-3">
    {!p.isLedger && p.patientName && <div className="surface-card rounded-card flex items-center gap-3 p-4">
      <Avatar className="h-12 w-12"><AvatarFallback>{p.initials || 'P'}</AvatarFallback></Avatar>
      <div className="min-w-0"><p className="text-xs text-muted-foreground">Payer</p><p className="font-semibold break-words">{p.patientName}</p>
        {p.patientContact && <p className="text-xs text-muted-foreground break-words">{p.patientContact}</p>}</div>
    </div>}
    <WorkflowGroup family="metric" iconRows>
      <WorkflowRow icon={Clock} label={p.timeLabel} detail={p.timestamp} valueOnRight summary />
      {!p.isLedger && <WorkflowRow icon={Building} label="Facility" detail={p.facilityName} valueOnRight summary />}
      {p.grossAmount && <WorkflowRow icon={Wallet} label="Gross patient receipt" detail={p.grossAmount} valueOnRight summary />}
      {!p.isLedger && p.facilityAddress && <WorkflowRow icon={Building} label="Facility address" detail={p.facilityAddress} summary />}
      {!p.isLedger && !p.feeEntry && <WorkflowRow icon={Wallet} label="iVisit fee" detail={p.fee ?? 'Not recorded'} valueOnRight summary />}
      {p.reference && <WorkflowRow icon={Hash} label="Reference" detail={p.reference} copyValue={p.reference} copyLabel="Copy record reference" />}
    </WorkflowGroup>
    {p.evidenceBasis && <p className="px-2 text-xs text-muted-foreground">{p.evidenceBasis}</p>}
  </div>
);

export const WalletRecordCopilot = ({ item, kind, onBeforeOpen }) => (
  <CopilotActionButton compact label="Explain this record" request={createWalletRecordRequest({ record: item?.source_payment_id ? {...item, id:item.source_payment_id, amount:item.original_amount} : item, kind })} onBeforeOpen={onBeforeOpen} />
);

export const walletRecordSheetProps = ({ item, kind, wallet, formatCurrency, onClose }) => {
  const p = walletRecordProjection({ item, kind, wallet, formatCurrency });
  return {
    isOpen: Boolean(item), onClose,
    summaryWorkflow: true, compactSummary: true, workflowDisclosure: true, secondaryFocus: true,
    title: p.title, eyebrow: p.isLedger ? 'Transaction' : p.feeEntry ? 'Platform fee' : 'Patient payment', icon: p.icon,
    iconTone: p.isCredit ? 'hsl(160 84% 39%)' : 'hsl(215 16% 47%)',
    statusPill: { label: p.statusLabel, className: p.tone },
    summaryActions: <WalletRecordOverview projection={p} />,
    secondaryLabel: p.isLedger ? 'Details' : 'Receipt',
    secondaryIdentity: { icon: FileText },
    disclosureChildren: <><WalletRecordEvidence projection={p} /><WalletRecordCopilot item={item} kind={kind} onBeforeOpen={onClose}/></>,
  };
};
