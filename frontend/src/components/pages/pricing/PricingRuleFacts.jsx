import React from 'react';
import {CopilotActionButton,createPricingRuleRequest} from '../../../features/copilot';
import { Trash2, CalendarPlus, Calculator, FileText } from 'lucide-react';
import { facilityIdentity, rateIdentity, bedIdentity } from '../../../constants/recordIdentity';
import { WorkflowGroup, WorkflowRow } from '../../modals/hospital/HospitalWorkflowLayout';
import { formatPricingAmountWithUnit, formatPricingRelativeDate, formatResolvedPricePreview, getPricingDescription, getPricingRuleName, getPricingRuleType, getPricingRateIdentity, getPricingScopeLabel, isGlobalPricingRule } from './pricingPageModel';

export const PricingRuleFacts = ({ price, resolvedPreview, onEditPrice, onRemovePrice }) => {
  const family = price.family || price._pricingType || (price.price_per_night !== undefined ? 'room' : 'service');
  const globalRule = isGlobalPricingRule(price);
  const description = getPricingDescription(price);
  return (
    <><WorkflowGroup iconRows>
        <WorkflowRow {...facilityIdentity.price_range} label="Price" detail={formatPricingAmountWithUnit(price)} valueOnRight onClick={onEditPrice} />
        <WorkflowRow {...(family==='room'?bedIdentity('all'):rateIdentity({family:'service'}))} label="Family" detail={family === 'room' ? 'Room rate' : 'Care service'} valueOnRight />
        <WorkflowRow {...getPricingRateIdentity(price)} label="Type" detail={getPricingRuleType(price) || 'Unknown'} valueOnRight />
        <WorkflowRow {...(globalRule?facilityIdentity.source:facilityIdentity.name)} label="Applies to" detail={getPricingScopeLabel(price)} valueOnRight />
        {description && <WorkflowRow icon={FileText} label="Description" detail={description} />}
        <WorkflowRow icon={CalendarPlus} label="Created" detail={formatPricingRelativeDate(price.created_at) || 'Not set'} valueOnRight />
        <WorkflowRow {...facilityIdentity.recordUpdated} label="Updated" detail={formatPricingRelativeDate(price.updated_at) || 'Not set'} valueOnRight />
        <WorkflowRow icon={Calculator} tone="success" label="Resolved price" detail={resolvedPreview.status === 'loading' ? 'Loading…' : formatResolvedPricePreview(resolvedPreview, price) || 'Not set'} valueOnRight />
        {onRemovePrice && <WorkflowRow icon={Trash2} tone="danger" label="Remove price" onClick={onRemovePrice} />}
    </WorkflowGroup>
    <CopilotActionButton compact label="Explain this price" request={createPricingRuleRequest({name:getPricingRuleName(price),amount:formatPricingAmountWithUnit(price),family:family==='room'?'Room rate':'Care service',type:getPricingRuleType(price),scope:getPricingScopeLabel(price),globalRule})}/></>
  );
};
