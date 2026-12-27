import React from 'react';
import {
  Ambulance,
  Ban,
  Building2,
  CheckCircle,
  Clock,
  Eye,
  Hash,
  Mail,
  MapPin,
  Phone,
  FileText,
  Shield,
  Stethoscope,
  Tag,
} from 'lucide-react';
import { CopilotActionButton } from '../../../features/copilot';
import { createApprovalRecordRequest } from '../../../features/copilot/staffApprovalEvidence';
import { getAvatarFallback } from '../../../lib/avatarUtils';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { resolveVital } from '../../../constants/vitalTracks';
import { formatRelativeTime } from '../../../utils/activityUtils';
import { getFacilityReviewGates, getProviderPersonaKind, formatOnboardingStatus, formatPayoutMethod } from '../../pages/verification/verificationQueueModel';
import {
  APPROVE_TONE,
  isPendingItem,
  itemStatusKey,
  providerPersonaLabel,
  providerPersonaTone,
  tokenLabel,
} from './mobileVerificationModel';

export const getMobileProviderPersonaIcon = (providerType) => (
  getProviderPersonaKind(providerType) === 'responder' ? Ambulance : Stethoscope
);

export const MobileVerificationDetailSheet = ({
  activeItem,
  setActiveItem,
  queueType,
  canApprove,
  onViewProvider,
  onVerifyProvider,
  onVerifyOrganization,
}) => {
  if (!activeItem) return null;

  const item = activeItem;
  const isProviders = queueType === 'providers';
  const pending = isPendingItem(item, queueType);
  const statusKey = itemStatusKey(item, queueType);
  const vital = resolveVital('verification', statusKey);
  const title = isProviders ? (item.full_name || item.username || item.email || 'Unknown') : (item.name || 'Unknown');
  const appliedAt = item.created_at ? formatRelativeTime(item.created_at) : null;
  const idValue = item.display_id || item.id || 'Not available';
  const canApproveNow = pending && canApprove;
  const managedPending = !isProviders && item.management_activation_pending === true;
  const needsManagedEvidence = managedPending && !getFacilityReviewGates(item).canApproveFacility;

  const approveProvider = canApproveNow && isProviders && onVerifyProvider
    ? {
      label: 'Approve',
      icon: CheckCircle,
      tone: APPROVE_TONE,
      onClick: () => {
        setActiveItem(null);
        onVerifyProvider(item.id, true);
      },
    }
    : null;
  const approveOrganization = canApproveNow && !isProviders && !managedPending && onVerifyOrganization
    ? {
      label: 'Approve',
      icon: CheckCircle,
      tone: APPROVE_TONE,
      onClick: () => {
        setActiveItem(null);
        onVerifyOrganization(item.id, true);
      },
    }
    : null;
  const rejectOrganization = canApproveNow && !isProviders && onVerifyOrganization
    ? {
      label: 'Reject',
      icon: Ban,
      'aria-label': `Reject ${title}`,
      onClick: () => {
        setActiveItem(null);
        onVerifyOrganization(item.id, false);
      },
    }
    : null;
  // The facility dossier is shared with tablet/desktop; mobile must reach
  // the same private View and exact evidence gates, never an inline expansion.
  const viewFacility = !isProviders && onViewProvider
    ? {
      label: managedPending ? 'Review' : 'View',
      icon: Eye,
      onClick: () => {
        setActiveItem(null);
        onViewProvider(item);
      },
    }
    : null;
  let primary;
  let secondary;
  if (approveProvider) {
    primary = approveProvider;

  } else if (approveOrganization) {
    primary = approveOrganization;
    secondary = rejectOrganization || undefined;
  } else if (viewFacility) {
    primary = viewFacility;
    secondary = rejectOrganization || undefined;
  }

  return (
    <MobileDetailSheet
      isOpen={Boolean(activeItem)}
      onClose={() => setActiveItem(null)}
      icon={isProviders ? getMobileProviderPersonaIcon(item.provider_type) : Building2}
      iconTone={isProviders ? providerPersonaTone(item.provider_type) : vital.tone}
      eyebrow={isProviders ? providerPersonaLabel(item.provider_type) : 'Facility'}
      title={title}
      profileHero={isProviders}
      profileCentered={isProviders}
      avatarUrl={isProviders ? item.avatar_url || item.image_uri || undefined : undefined}
      avatarInitials={isProviders ? getAvatarFallback(item) : undefined}
      statusPill={vital.pill}
      vital={{
        steps: vital.steps,
        currentKey: vital.currentKey,
        tone: vital.tone,
        cancelled: vital.cancelled,
        label: 'Verification',
      }}
      islands={isProviders ? [
        item.email && { icon: Mail, label: 'Email', value: item.email, href: `mailto:${item.email}` },
        { icon: Tag, label: 'Role', value: tokenLabel(item.role, 'provider') },
        item.provider_type && {
          icon: getMobileProviderPersonaIcon(item.provider_type),
          label: 'Type',
          value: tokenLabel(item.provider_type),
        },
        appliedAt && { icon: Clock, label: 'Applied', value: appliedAt },
        { icon: Hash, label: 'ID', value: idValue },
      ] : [
        item.address && { icon: MapPin, label: 'Address', value: item.address },
        { icon: Tag, label: 'Type', value: tokenLabel(item.type, 'facility') },
        { icon: Shield, label: 'Status', value: tokenLabel(item.verification_status, 'pending') },
        appliedAt && { icon: Clock, label: 'Registered', value: appliedAt },
        { icon: Hash, label: 'ID', value: idValue },
      ]}
      summaryWorkflow={isProviders}
      secondaryFocus={isProviders}
      workflowDisclosure={isProviders}
      secondaryLabel="More information"
      secondaryIdentity={{ icon: FileText, tone: 'muted' }}
      secondaryIslands={isProviders ? [
        item.phone && { icon: Phone, label: 'Phone', value: item.phone, href: `tel:${item.phone}` },
        item.username && item.username !== title && { icon: Tag, label: 'Username', value: item.username },
        item.full_name && item.full_name !== title && {icon: Tag, label:'Legal name',value:item.full_name},
        item.organization_name && {icon: Building2,label:'Organization',value:item.organization_name},
        item.onboarding_status && {icon: Shield,label:'Onboarding',value:formatOnboardingStatus(item.onboarding_status)},
        formatPayoutMethod(item) && {icon: Tag,label:'Payout method',value:formatPayoutMethod(item)},
        { icon: Shield, label: 'BVN' , value: item.bvn_verified === true ? 'Verified' : 'Pending' },
      ].filter(Boolean) : []}
      primary={primary}
      secondary={secondary}
    >
      <CopilotActionButton label="Explain review status" request={createApprovalRecordRequest({queueType,status:vital.pill.label,canApprove})} onBeforeOpen={()=>setActiveItem(null)}/>
      {needsManagedEvidence && canApprove && (
        <p className="text-sm text-muted-foreground">
          Accept the facility evidence before approval.
        </p>
      )}
      {approveOrganization && viewFacility && (
        <button type="button" onClick={viewFacility.onClick} className="w-full rounded-button py-2 text-sm font-medium text-muted-foreground">
          View application
        </button>
      )}      {pending && !canApprove && (
        <div className="flex h-11 w-full items-center justify-center rounded-button bg-amber-500/10 text-sm font-semibold text-amber-700 dark:text-amber-200">
          ADMIN REVIEW
        </div>
      )}
    </MobileDetailSheet>
  );
};
