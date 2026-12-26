import React from 'react';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { useResolvedPricePreview } from '../../pages/pricing/useResolvedPricePreview';
import { PricingRuleFacts } from '../../pages/pricing/PricingRuleFacts';
import { getMobilePricingTitle } from './mobilePricingModel';

export const MobilePricingDetailSheet = ({ activeItem, onClose, onOpenFacilityPricing }) => {
  const resolvedPreview = useResolvedPricePreview(activeItem);
  if (!activeItem) return null;
  return (
    <MobileDetailSheet isOpen onClose={onClose}
      title={getMobilePricingTitle(activeItem)}
      summaryWorkflow
      primary={onOpenFacilityPricing?{label:'Configure facility pricing',onClick:()=>onOpenFacilityPricing(activeItem)}:undefined}
    >
      <PricingRuleFacts price={activeItem} resolvedPreview={resolvedPreview} />
    </MobileDetailSheet>
  );
};
