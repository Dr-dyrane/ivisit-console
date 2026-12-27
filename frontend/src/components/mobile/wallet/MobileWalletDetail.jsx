import {CopilotActionButton} from '../../../features/copilot';
import {createWalletRecordRequest} from '../../../features/copilot/finalDomainRequests';
import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Building,
  Clock,
  CreditCard,
  Eye,
  Hash,
  Wallet,
} from 'lucide-react';
import { statusPill } from '../../../constants/vitalTracks';
import {
  formatDateTime,
  formatServiceTypeLabel,
  getPaymentDescription,
  isCompletedPayment,
  normalizedValue,
} from '../../pages/wallet/walletPageModel';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { WorkflowGroup, WorkflowRow } from '../../modals/hospital/HospitalWorkflowLayout';

const readyColor = 'hsl(160 84% 39%)';
const waitingColor = 'hsl(38 92% 50%)';
const infoColor = 'hsl(199 89% 48%)';
const dangerColor = 'hsl(var(--destructive))';
const neutralColor = 'hsl(215 16% 47%)';

export const getMobileWalletDetailProps = ({
  activeEntry,
  setActiveEntry,
  wallet,
  formatCurrency,
  onOpenPayment,
}) => {
  if (!activeEntry) return null;

  const { item, kind } = activeEntry;
  const isLedger = kind === 'ledger';
  const paymentStatus = normalizedValue(item.status);
  const isCredit = isLedger && normalizedValue(item.transaction_type) === 'credit';
  const iconTone = isLedger
    ? (isCredit ? readyColor : neutralColor)
    : paymentStatus === 'completed'
      ? readyColor
      : ['failed', 'declined'].includes(paymentStatus)
        ? dangerColor
        : paymentStatus === 'refunded'
          ? infoColor
          : waitingColor;
  const amount = item.amount == null || item.amount === '' ? NaN : Number(item.amount);
  const entryCurrency = isLedger ? wallet?.currency : item.currency;
  const direction = amount !== 0 && isLedger && ['credit','debit'].includes(normalizedValue(item.transaction_type)) ? (isCredit ? '+' : '-') : '';
  const signedAmount = Number.isFinite(amount) && /^[A-Z]{3}$/i.test(entryCurrency||'') ? direction + formatCurrency(direction ? Math.abs(amount) : amount, entryCurrency) : 'Unavailable';
  const typeLabel = formatServiceTypeLabel(item.transaction_type) || 'Transaction';
  const methodLabel = formatServiceTypeLabel(item.payment_method) || 'Unavailable';
  const facilityName = item.emergency_requests?.hospitals?.name || 'Hospital unavailable';
  const referenceValue = item.reference_id || item.external_reference || null;
  const RowIcon = isLedger ? (isCredit ? ArrowDownLeft : normalizedValue(item.transaction_type)==='debit' ? ArrowUpRight : Wallet) : CreditCard;
  const pill = isLedger ? statusPill(item.transaction_type) : statusPill(item.status);

  return {
    isOpen: true,
    summaryWorkflow: true, compactSummary: true, workflowDisclosure: true,
    onClose: () => setActiveEntry(null),
    icon: RowIcon,
    iconTone,
    eyebrow: isLedger ? typeLabel : 'Patient payment',
    title: isLedger ? signedAmount : getPaymentDescription(item),
    statusPill: pill,
    summaryActions: <><WorkflowGroup iconRows family="metric">
      {(isLedger ? [
      { icon: isCredit ? ArrowDownLeft : ArrowUpRight, label: 'Type', value: typeLabel },
      { icon: Wallet, label: 'Amount', value: signedAmount },
      referenceValue && { icon: Hash, label: 'Reference', value: referenceValue },
      { icon: Clock, label: 'Recorded', value: formatDateTime(item.created_at) },
    ] : [
      { icon: Wallet, label: 'Amount', value: signedAmount },
      { icon: CreditCard, label: 'Method', value: methodLabel },
      { icon: Building, label: 'Facility', value: facilityName },
      {
        icon: Clock,
        label: isCompletedPayment(item) ? 'Processed' : 'Recorded',
        value: formatDateTime(
          isCompletedPayment(item)
            ? item.processed_at || item.updated_at || item.created_at
            : item.created_at,
        ),
      },
    ]).filter(Boolean).map(({icon,label,value})=><WorkflowRow key={label} icon={icon} label={label} detail={value ?? 'Unavailable'} valueOnRight summary/>)}
    </WorkflowGroup>
      {!isLedger && onOpenPayment && <WorkflowRow label="Details" icon={Eye} onClick={()=>{setActiveEntry(null);onOpenPayment(item);}}/>}
      <CopilotActionButton compact label="Explain this record" request={createWalletRecordRequest({record:item,kind})} onBeforeOpen={()=>setActiveEntry(null)}/>
    </>,
    primary: !isLedger && onOpenPayment ? {
      label: 'Details',
      icon: Eye,
      onClick: () => {
        setActiveEntry(null);
        onOpenPayment(item);
      },
    } : undefined,
  };
};

export const MobileWalletDetail = (props) => {
  const detailProps = getMobileWalletDetailProps(props);
  return detailProps ? <MobileDetailSheet {...detailProps} /> : null;
};
