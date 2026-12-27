import React from 'react';
import { Building2, Check, Clock3, X } from 'lucide-react';
import { MobileListRow } from '../canon';
import { getApprovalProjection } from '../../pages/verification/verificationQueueModel';
import { getApprovalLabel, getApprovalToneClass } from '../../../constants/verificationStatus';
import { getProviderTypeIcon } from '../../pages/verification/approvalPresentation';
import { formatRelativeTime } from '../../../utils/activityUtils';
import { providerPersonaLabel, providerPersonaOrb, facilityOrbClass, tokenLabel } from './mobileVerificationModel';

// The exact compact record identity used by directory and route context. No
// email/address repeat, third line, decorative caret or inferred status.
export const ApprovalCompactRow = ({item, queueType, onOpen, dataAttr='data-mobile-approval-row', selectable=false, selected=false, current=false, selectionMode=false, onToggleSelect, onLongPress}) => {
  const projection = getApprovalProjection(item, queueType);
  const statusKey = projection.statusKey;
  const isProviders = projection.isProvider;
  const title = projection.primary;
  const facet = isProviders ? providerPersonaLabel(item.provider_type) : tokenLabel(item.type, 'facility');
  const rawTime = projection.applied;
  const stamp = rawTime && !Number.isNaN(new Date(rawTime).getTime()) ? formatRelativeTime(rawTime) : null;
  const Marker = statusKey === 'pending' ? Clock3 : statusKey === 'rejected' ? X : Check;
  const label = getApprovalLabel(statusKey);
  return <MobileListRow item={item} dataAttr={dataAttr} onOpen={onOpen} ariaLabel={title+', '+label}
    orbClass={isProviders ? providerPersonaOrb(item.provider_type) : facilityOrbClass(statusKey==='approved'?'verified':statusKey)}
    icon={isProviders ? getProviderTypeIcon(projection.meta) : Building2}
    title={title} meta={[facet,stamp].filter(Boolean).join(' · ')} fadeOverflow compactTrailing showStatusRail={false}
    orbMarker={{status:statusKey,label,className:getApprovalToneClass(statusKey),icon:<Marker size={11} strokeWidth={2.7}/>}}
    selectable={selectable} selected={selected} current={current} selectionMode={selectionMode} onToggleSelect={onToggleSelect} onLongPress={onLongPress}/>;
};
