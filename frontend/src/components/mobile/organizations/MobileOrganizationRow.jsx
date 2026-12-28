import { SpatialRecordGlyph } from '../../console/SpatialRecordGlyph';
import React from 'react';
import { MobileListRow, RowTrailingValue, ROW_IDENTITY_TONES } from '../canon/GroupedList';
import { formatOrganizationWalletForRow, getOrganizationIdentity, getOrganizationVerificationMeta } from '../../pages/organizations/organizationPageModel';
import { isDemoOrganization } from '../../../utils/demoProvenance';

export const MobileOrganizationRow = ({
  organization, selectionEnabled, selectedIdSet, selectionMode, onToggleSelect, onLongPress, onOpen,
}) => {
  const identity = getOrganizationIdentity(organization);
  const verification = getOrganizationVerificationMeta(organization);
  const demo = isDemoOrganization(organization);
  const StatusIcon = verification.icon;
  const amount = formatOrganizationWalletForRow(organization);
  const title = organization.name || 'Unnamed organization';
  return (
    <MobileListRow item={organization} dataAttr="data-mobile-organization-row" onOpen={onOpen}
      ariaLabel={[title, demo?'Demo coverage':verification.label, amount].join(', ')}
      orbClass={ROW_IDENTITY_TONES[identity.tone]} icon={() => <SpatialRecordGlyph kind="organization" icon={identity.icon} size={38} />} spatialIdentity
      title={title} roomy titleClassName="!text-sm" fadeOverflow showStatusRail={false}
      orbMarker={!demo?{status:verification.key,label:verification.label,className:verification.tone,icon:<StatusIcon size={11} strokeWidth={2.7}/>} : null}
      trailing={<RowTrailingValue primary={!demo && organization.wallet_balance != null && Boolean(organization.wallet_currency)}>{amount === 'Not available' ? '—' : amount}</RowTrailingValue>}
      selectable={selectionEnabled} selected={selectedIdSet.has(organization.id)} selectionMode={selectionMode}
      onToggleSelect={onToggleSelect} onLongPress={onLongPress}/>
  );
};
