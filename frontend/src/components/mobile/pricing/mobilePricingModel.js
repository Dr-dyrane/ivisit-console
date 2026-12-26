import { resolveAdaptiveGroups } from '../../../utils/adaptiveGrouping';
import { formatPricingAmount, formatPricingAmountWithUnit, getPricingFacilityName, isGlobalPricingRule } from '../../pages/pricing/pricingPageModel';

export const formatPricingLabel = (value, fallback = 'Unknown') => String(value || fallback)
  .replace(/_/g, ' ')
  .replace(/\b\w/g, (letter) => letter.toUpperCase());

export const getMobilePricingAmount = (item = {}) => Number(
  item.amount ?? item.base_price ?? item.price_per_night ?? 0,
) || 0;

export const getMobilePricingFamily = (item = {}) => (
  item.family
  || item._pricingType
  || (item.price_per_night !== undefined ? 'room' : 'service')
);

export const getMobilePricingUpdatedAt = (item = {}) => (
  item.updatedAt || item.updated_at || item.created_at
);

export const isMobileGlobalPricingRule = isGlobalPricingRule;

export const formatMobilePricingMoney = formatPricingAmount;
export const formatMobilePricingValue = formatPricingAmountWithUnit;

export const getMobilePricingCounts = ({ pricingProjection, allPricing = [] }) => {
  const summary = pricingProjection?.summary || {};
  if (summary.facetCounts) return summary.facetCounts;
  const total = Number(pricingProjection?.totalCount ?? allPricing.length ?? 0);

  return {
    all: total,
    global: Number(
      summary.globalFallbackCount
      ?? allPricing.filter(isMobileGlobalPricingRule).length,
    ),
    override: Number(
      summary.facilityPriceCount
      ?? allPricing.filter((item) => !isMobileGlobalPricingRule(item)).length,
    ),
  };
};

export const getMobilePricingKpis = (counts) => [['all','Rules'],['services','Care services'],['rooms','Room rates'],['global','Platform'],['override','Facility']].map(([id,label])=>({id,label,value:counts[id]??null,color:'hsl(var(--muted-foreground))'}));

export const getMobilePricingScopeCount = (counts, kpiFilter) => {
  return counts[kpiFilter] ?? counts.all;
};

export const hasMobilePricingFilters = ({ searchTerm, kpiFilter, activeTab }) => (
  Boolean(searchTerm) || kpiFilter !== 'all' || activeTab !== 'all'
);

export const getMobilePricingGroups = (items) => resolveAdaptiveGroups(items, [
  {
    key: 'scope',
    assign: (item) => (isMobileGlobalPricingRule(item) ? 'platform' : 'facility'),
    labelFor: (key) => (key === 'platform' ? 'Platform fallback' : 'Facility price'),
    order: (keys) => ['facility', 'platform'].filter((key) => keys.includes(key)),
  },
  {
    type: 'coarse-recency',
    key: 'updated',
    getDate: getMobilePricingUpdatedAt,
  },
]).groups;

export const getMobilePricingTitle = (item = {}) => (
  item.name || item.service_name || item.room_name || 'Unnamed price'
);

// Source identity is already on the orb and may be on the group heading.
// Only a facility name adds necessary differentiation below the rule.
export const getMobilePricingMeta = (item = {}) => (
  isMobileGlobalPricingRule(item) ? null : getPricingFacilityName(item)
);
