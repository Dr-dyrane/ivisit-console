import React from 'react';
import { Building2 } from 'lucide-react';
import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import {HospitalVerificationBadge} from '../hospitals/HospitalVerificationBadge';
import {getAvatarFallback} from '../../../lib/avatarUtils';
import { MobileListRow, RowTrailingValue } from '../canon/GroupedList';
import { getApprovalProjection } from '../../pages/verification/verificationQueueModel';
import { getApprovalLabel, getApprovalToneClass, getApprovalIcon } from '../../../constants/verificationStatus';
import { getProviderTypeIcon } from '../../pages/verification/approvalPresentation';
import { formatRelativeTime } from '../../../utils/activityUtils';
import { providerPersonaLabel, providerPersonaOrb, facilityOrbClass } from './mobileVerificationModel';

const FacilityApprovalGlyph = ({size}) => <SpatialRecordGlyph kind="approval" icon={Building2} size={size}/>;

// The exact compact record identity used by directory and route context. No
// email/address repeat, third line, decorative caret or inferred status.
export const ApprovalCompactRow = ({item, queueType, onOpen, dataAttr='data-mobile-approval-row', selectable=false, selected=false, current=false, selectionMode=false, onToggleSelect, onLongPress}) => {
  const projection = getApprovalProjection(item, queueType);
  const statusKey = projection.statusKey;
  const isProviders = projection.isProvider;
  const title = projection.primary;
  const facet = isProviders && item.provider_type ? providerPersonaLabel(item.provider_type) : null;
  const rawTime = projection.applied;
  const stamp = rawTime && !Number.isNaN(new Date(rawTime).getTime()) ? formatRelativeTime(rawTime) : null;
  const Marker = getApprovalIcon(statusKey);
  const label = getApprovalLabel(statusKey);
  return <MobileListRow item={item} dataAttr={dataAttr} onOpen={onOpen} ariaLabel={[title,label,facet,stamp].filter(Boolean).join(', ')}
    orbClass={isProviders ? providerPersonaOrb(item.provider_type) : facilityOrbClass(statusKey==='approved'?'verified':statusKey)}
    icon={isProviders ? getProviderTypeIcon(projection.meta) : FacilityApprovalGlyph}
    spatialIdentity={!isProviders} iconSize={isProviders ? 20 : 38}
    avatarUrl={isProviders ? projection.avatarUrl : undefined} avatarInitials={isProviders ? getAvatarFallback(item) : undefined}
    titleAdornment={!isProviders&&item.verified===true&&item.verification_status==='verified' ? <HospitalVerificationBadge verified decorative/> : null}
    title={title} meta={facet} trailing={<RowTrailingValue>{stamp}</RowTrailingValue>} roomy titleClassName="!text-sm" fadeOverflow compactTrailing showStatusRail={false}
    orbMarker={{status:statusKey,label,className:getApprovalToneClass(statusKey),icon:<Marker size={11} strokeWidth={2.7}/>}}
    selectable={selectable} selected={selected} current={current} selectionMode={selectionMode} onToggleSelect={onToggleSelect} onLongPress={onLongPress}/>;
};
