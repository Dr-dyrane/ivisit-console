import React from 'react';
import { BadgeDollarSign, Building2, CalendarPlus, Calculator, Clock, FileText, Globe, Tag, Layers } from 'lucide-react';
import { MobileDetailSheet } from '../MobileDetailSheet';
import { WorkflowGroup, WorkflowRow } from '../../modals/hospital/HospitalWorkflowLayout';
import {
  formatPricingAmountWithUnit, formatPricingRelativeDate, formatResolvedPricePreview,
  getPricingDescription, getPricingRuleType, getPricingScopeLabel, isGlobalPricingRule,
} from '../../pages/pricing/pricingPageModel';
import { useResolvedPricePreview } from '../../pages/pricing/useResolvedPricePreview';
import { getMobilePricingFamily, getMobilePricingTitle } from './mobilePricingModel';

export const MobilePricingDetailSheet = ({ activeItem, onClose, onOpenFacilityPricing }) => {
  const resolvedPreview = useResolvedPricePreview(activeItem);
  if (!activeItem) return null;
  const family = getMobilePricingFamily(activeItem);
  const globalRule = isGlobalPricingRule(activeItem);
  const description = getPricingDescription(activeItem);

  return (
    <MobileDetailSheet
      isOpen
      onClose={onClose}
      title={getMobilePricingTitle(activeItem)}
      summaryWorkflow
      primary={onOpenFacilityPricing?{label:'Configure facility pricing',onClick:()=>onOpenFacilityPricing(activeItem)}:undefined}
    >
      <WorkflowGroup iconRows>
        <WorkflowRow icon={BadgeDollarSign} label="Price" detail={formatPricingAmountWithUnit(activeItem)} valueOnRight />
        <WorkflowRow icon={Layers} label="Family" detail={family === 'room' ? 'Room rate' : 'Care service'} valueOnRight />
        <WorkflowRow icon={Tag} label="Type" detail={getPricingRuleType(activeItem) || 'Unknown'} valueOnRight />
        <WorkflowRow icon={globalRule ? Globe : Building2} label="Applies to" detail={getPricingScopeLabel(activeItem)} tone={globalRule?'warning':'success'} valueOnRight />
        {description && <WorkflowRow icon={FileText} label="Description" detail={description} />}
        <WorkflowRow icon={CalendarPlus} label="Created" detail={formatPricingRelativeDate(activeItem.created_at) || 'Not set'} valueOnRight />
        <WorkflowRow icon={Clock} label="Updated" detail={formatPricingRelativeDate(activeItem.updated_at) || 'Not set'} valueOnRight />
        <WorkflowRow icon={Calculator} label="Resolved price" detail={resolvedPreview.status === 'loading' ? 'Loading…' : formatResolvedPricePreview(resolvedPreview, activeItem) || 'Not set'} valueOnRight />
      </WorkflowGroup>
    </MobileDetailSheet>
  );
};
