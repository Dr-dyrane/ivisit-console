import React from 'react';
import { MobileOrganizationDetailSheet } from '../mobile/organizations/MobileOrganizationDetailSheet';

// This page owns a registry, never creation, edit, retirement, or approval writes.
// Those lifecycle commands remain in their authoritative onboarding and approvals flows.
export const OrganizationModal = ({isOpen,onClose,organization,mode}) =>
  isOpen && mode==='view' ? <MobileOrganizationDetailSheet key={organization?.id} organization={organization} onClose={onClose}/> : null;

export default OrganizationModal;
