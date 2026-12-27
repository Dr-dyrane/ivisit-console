import React from 'react';
import { SubscriptionModal } from '../../modals/SubscriptionModal';

// Do not duplicate lifecycle evidence or offer unsupported write commands on phones.
export const MobileSubscriptionDetailSheet = ({ activeSubscriber, onClose, canRead=false }) => {
  if (!canRead || !activeSubscriber) return null;
  return <SubscriptionModal isOpen canRead={canRead} mode="view" subscriber={activeSubscriber} onClose={onClose}/>;
};
