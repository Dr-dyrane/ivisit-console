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
  const amount = formatOrganizationWalletForRow(organization);
  const title = organization.name || 'Unnamed organization';
  return (
    <MobileListRow item={organization} dataAttr="data-mobile-organization-row" onOpen={onOpen}
      ariaLabel={[title, demo?'Demo coverage':verification.label, amount].join(', ')}
      orbClass={ROW_IDENTITY_TONES[identity.tone]} icon={identity.icon}
      title={title} roomy titleClassName="!text-sm" fadeOverflow
        meta={demo ? null : verification.label}
      trailing={<RowTrailingValue primary={!demo && organization.wallet_balance != null && Boolean(organization.wallet_currency)}>{amount === 'Not available' ? null : amount}</RowTrailingValue>}
      selectable={selectionEnabled} selected={selectedIdSet.has(organization.id)} selectionMode={selectionMode}
      onToggleSelect={onToggleSelect} onLongPress={onLongPress}/>
  );
};
