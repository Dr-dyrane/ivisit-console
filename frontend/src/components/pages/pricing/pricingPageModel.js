import { formatRelativeTime } from '../../../utils/activityUtils';
import { rateIdentity, bedIdentity, facilityIdentity } from '../../../constants/recordIdentity';
import { emergencyStatusIdentity } from '../../../constants/vitalTracks';
import { BadgeDollarSign } from 'lucide-react';

export const PRICING_MUTATION_COMMANDS_ENABLED = false;

export const PRICING_SCOPE_UNAVAILABLE_MESSAGE =
  'Price changes need a selected facility before they can run.';

export const EMPTY_PRICING_SUMMARY = Object.freeze({
  globalFallbackCount: 0,
  facilityPriceCount: 0,
  averageAmount: null,
  recentCount: 0,
  basis: 'current_filter',
});

export const EMPTY_PRICING_PROJECTION = Object.freeze({
  rows: [],
  totalCount: 0,
  summary: EMPTY_PRICING_SUMMARY,
  readState: Object.freeze({
    basis: 'current_filter',
  }),
});

// Rate categories use the same identity as Hospital's price editor. Scope is
// a price source, not a clinical achievement or warning.
const FACET_IDENTITY = {
  all: {icon: BadgeDollarSign, tone:'muted'},
  services: rateIdentity({family:'service'}),
  rooms: bedIdentity('all'),
  global: facilityIdentity.source,
  override: facilityIdentity.name,
};
const FACET_PALETTE = {
  muted: { color:'hsl(var(--muted-foreground))', colorClass:'text-muted-foreground', activeClass:'bg-foreground/[0.06] text-foreground' },
  primary: { color:emergencyStatusIdentity('arrived').accent, colorClass:'text-sky-700 dark:text-sky-200', activeClass:'bg-sky-500/10 text-sky-800 dark:text-sky-100' },
  success: { color:emergencyStatusIdentity('completed').accent, colorClass:'text-emerald-700 dark:text-emerald-200', activeClass:'bg-emerald-500/10 text-emerald-800 dark:text-emerald-100' },
};
export const PRICING_KPI_DEFINITIONS = Object.freeze([
  ['all','All','totalCount'],['services','Care services','services'],['rooms','Room rates','rooms'],
  ['global','Platform fallback','globalFallbackCount'],['override','Facility prices','facilityPriceCount'],
].map(([id,label,countKey])=>({id,label,countKey,...FACET_IDENTITY[id],...FACET_PALETTE[FACET_IDENTITY[id].tone]})));
export const activePricingFacet=(family,scope)=>family&&family!=='all'?family:scope||'all';
export const pricingFacetFilters=facet=>({family:['services','rooms'].includes(facet)?facet:'all',kpiFilter:['global','override'].includes(facet)?facet:'all'});

export const PRICING_SIGNAL_TONES = Object.freeze({
  primary: 'bg-sky-500/10 text-sky-700 shadow-e2 dark:text-sky-200',
  clear: 'bg-emerald-500/10 text-emerald-700 shadow-e2 dark:text-emerald-200',
  warning: 'bg-amber-500/10 text-amber-700 shadow-e2 dark:text-amber-200',
  danger: 'bg-destructive/12 text-destructive shadow-e2',
  muted: 'bg-foreground/[0.055] text-muted-foreground dark:bg-white/[0.06]',
});

export const normalizePricingProjection = (projection = EMPTY_PRICING_PROJECTION) => {
  const source = projection && typeof projection === 'object'
    ? projection
    : EMPTY_PRICING_PROJECTION;

  return {
    ...EMPTY_PRICING_PROJECTION,
    ...source,
    rows: Array.isArray(source.rows) ? source.rows : [],
    totalCount: Number(source.totalCount) || 0,
    summary: {
      ...EMPTY_PRICING_SUMMARY,
      ...(source.summary || {}),
    },
    readState: {
      ...EMPTY_PRICING_PROJECTION.readState,
      ...(source.readState || {}),
    },
  };
};

export const getPricingRoleKind = ({ admin, orgAdmin, provider, driver }) => {
  if (admin) return 'admin';
  if (orgAdmin) return 'org_admin';
  if (provider) return driver ? 'driver' : 'provider';
  return 'viewer';
};

export const buildPricingPageQuery = ({
  activeTab,
  organizationId,
  searchTerm,
  kpiFilter,
  sortDirection,
  isMobile,
  currentPage,
  itemsPerPage,
}) => ({
  family: activeTab,
  organizationId,
  search: searchTerm,
  scope: kpiFilter,
  sortDirection,
  page: isMobile ? 1 : currentPage,
  pageSize: isMobile ? currentPage * itemsPerPage : itemsPerPage,
});

export const buildPricingAnalytics = ({ summary, totalCount }) => ({
  total: totalCount,
  active: totalCount,
  recent: summary?.recentCount || 0,
  byCategory: {
    global: summary?.globalFallbackCount || 0,
    override: summary?.facilityPriceCount || 0,
  },
});

export const buildPricingRouteContext = ({
  pricing,
  focusedPrice,
  summary,
  totalCount,
  activeTab,
  kpiFilter,
  searchTerm,
  loading,
  loadError,
  projection,
  canCreate = false,
}) => ({
  pricing,
  recentPricing: pricing.slice(0, 4),
  focusedPrice,
  summary,
  totalCount,
  activeTab,
  kpiFilter,
  searchTerm,
  loading,
  error: loadError,
  readState: projection.readState,
  scope: projection.scope,
  canManagePricing: PRICING_MUTATION_COMMANDS_ENABLED,
  canCreate: canCreate === true,
});

export const createPricingDesktopFilters = ({ searchTerm, activeTab, kpiFilter }) => ({
  search: searchTerm,
  family: activeTab,
  kpiFilter,
});

export const getPricingKpiCount = (summary, totalCount, id) => {
  if (summary?.facetCounts) return summary.facetCounts[id] ?? null;
  if (['services','rooms'].includes(id)) return null;
  if (id === 'all') return Number(summary?.totalCount ?? totalCount ?? 0);
  const definition = PRICING_KPI_DEFINITIONS.find((option) => option.id === id);
  return Number(summary?.[definition?.countKey] || 0);
};

export const getPricingRuleName = (row = {}) => (
  row.name || row.service_name || row.room_name || 'Unnamed pricing rule'
);

export const getPricingAmountValue = (row = {}) => (
  Number(row.amount ?? row.base_price ?? row.price_per_night ?? 0) || 0
);

export const formatPricingAmount = (row = {}) => {
  const raw = row.amount ?? row.base_price ?? row.price_per_night;
  if (raw == null || raw === '' || !Number.isFinite(Number(raw))) return 'Price not set';
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: row.currency || 'USD',
  }).format(Number(raw));
};

export const formatPricingDate = (value) => (
  value && !Number.isNaN(new Date(value).getTime())
    ? new Date(value).toLocaleDateString()
    : 'Not set'
);

// ADOPT-59: created_at vs updated_at rendered distinctly (new rule vs
// repriced) with the shared relative formatter. Null stays null so DetailLine
// renders its honest absent state.
export const formatPricingRelativeDate = (value) => (
  value && !Number.isNaN(new Date(value).getTime())
    ? formatRelativeTime(value)
    : null
);

// ADOPT-58: room_pricing.price_per_night is the only unit truth on pricing
// rows (types/database.ts room_pricing.Row); service_pricing.base_price has
// no unit or duration column, so service rows render no suffix.
export const getPricingUnitSuffix = (row = {}) => {
  const family = row.family || row._pricingType;
  if (family === 'room') return '/ night';
  if (!family && Object.prototype.hasOwnProperty.call(row, 'price_per_night')) return '/ night';
  return null;
};

export const formatPricingAmountWithUnit = (row = {}) => {
  const suffix = getPricingUnitSuffix(row);
  const amount = formatPricingAmount(row);
  return suffix && amount !== 'Price not set' ? `${amount} ${suffix}` : amount;
};

// ADOPT-64: honest render states for the read-only resolved-price preview.
// Loading/idle stay null (the rail shims those); every other state names
// itself instead of inventing a price.
export const formatResolvedPricePreview = (preview, row = {}) => {
  if (!preview || preview.status === 'idle' || preview.status === 'loading') return null;
  if (preview.status === 'error') return 'Preview unavailable';
  if (preview.status === 'unavailable') return 'No resolution key';
  if (preview.status !== 'resolved' || !preview.row) return 'No resolved price';
  const amount = new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: preview.row.currency || 'USD',
  }).format(preview.row.price);
  const suffix = getPricingUnitSuffix(row);
  const amountLabel = suffix ? `${amount} ${suffix}` : amount;
  return preview.row.name ? [amountLabel, preview.row.name].join(' \u00b7 ') : amountLabel;
};

// service_type / room_type are the price-resolution keys: they say WHICH price
// a rule resolves. Normalized rows carry them as `type`; raw rows keep the
// family-specific column names.
export const getPricingRuleType = (row = {}) => {
  const type = row.type || row.service_type || row.room_type;
  const trimmed = typeof type === 'string' ? type.trim() : '';
  return trimmed || null;
};

export const getPricingDescription = (row = {}) => {
  const description = typeof row.description === 'string' ? row.description.trim() : '';
  return description || null;
};

export const getPricingRowMetaLine = (row = {}) => [
  formatPricingAmountWithUnit(row),
  getPricingRuleType(row),
].filter(Boolean).join(' \u00b7 ');

export const getPricingFacilityId = (row = {}) => row.hospital_id || row.hospitalId || null;
export const isGlobalPricingRule = (row = {}) => !getPricingFacilityId(row);

export const getPricingFacilityName = (row = {}) => row.facilityName || row.facility_name || null;
export const getPricingScopeLabel = (row = {}) => isGlobalPricingRule(row)
  ? 'Platform fallback'
  : getPricingFacilityName(row) || 'Facility unavailable';

// Full-desktop scope is display-only, from the already authorized projection.
// Explicit null means platform fallback. A missing, invalid, or conflicting
// key is not evidence of a global rule. Never substitute IDs or look up an
// unhydrated facility from the table renderer.
export const getPricingDesktopScope = (row = {}) => {
  const keys = [row.hospital_id, row.hospitalId].filter(value => value !== undefined);
  if (row.scopeKnown === false || !keys.length || keys.some(value => value !== keys[0])) {
    return { kind: 'unknown', label: 'Scope unavailable' };
  }
  if (keys[0] === null) return { kind: 'platform', label: 'Platform fallback' };
  if (typeof keys[0] !== 'string' || !keys[0].trim()) {
    return { kind: 'unknown', label: 'Scope unavailable' };
  }
  const name = getPricingFacilityName(row);
  return {
    kind: 'facility',
    label: typeof name === 'string' && name.trim() ? name.trim() : 'Facility unavailable',
  };
};

// Show facility subtext ONLY for the same rate at different hospitals.
// Match the canonical resolution key, not amount or updated date. Names
// are the fallback discriminator only where a key is absent.
const pricingFamily = (row = {}) => row.family || row._pricingType || (row.price_per_night !== undefined ? 'room' : 'service');
const pricingIdentityKey = row => [pricingFamily(row), (getPricingRuleType(row) || getPricingRuleName(row)).trim().toLowerCase()].join(':');
export const getPricingSourceIdentity = row => isGlobalPricingRule(row) ? { ...facilityIdentity.source, id: "platform", label: "Platform fallback" } : { ...facilityIdentity.name, id: "facility", label: "Facility price" };
export const getPricingRateIdentity = row => rateIdentity({family:pricingFamily(row), type:getPricingRuleType(row)?.toLowerCase()});
export const getPricingCardContext = (row = {}, rows = []) => {
  const facilityId = getPricingFacilityId(row);
  if (!facilityId) return null;
  const duplicated = rows.some(other => getPricingFacilityId(other) && getPricingFacilityId(other) !== facilityId && pricingIdentityKey(other) === pricingIdentityKey(row));
  return duplicated ? getPricingFacilityName(row) || 'Facility unavailable' : null;
};

export const getPricingScopeTone = (row) => (
  isGlobalPricingRule(row)
    ? 'bg-amber-500/10 text-amber-700 dark:text-amber-200'
    : 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200'
);

export const getPricingWorkspaceState = ({
  summary,
  totalCount,
  active,
  error,
  rowCount,
}) => {
  const option = PRICING_KPI_DEFINITIONS.find((item) => item.id === active)
    || PRICING_KPI_DEFINITIONS[0];
  const activeCount = getPricingKpiCount(summary, totalCount, active);
  const failedEmpty = Boolean(error) && rowCount === 0;
  const nouns = {all:['pricing rule','pricing rules'],services:['care service rate','care service rates'],rooms:['room rate','room rates'],global:['platform fallback','platform fallbacks'],override:['facility price','facility prices']};
  const [singular,plural] = nouns[option.id];
  const signalHeadline = activeCount == null ? plural[0].toUpperCase()+plural.slice(1) : activeCount ? `${activeCount} ${activeCount===1?singular:plural}` : `No ${plural}`;

  return {
    activeCount,
    failedEmpty,
    option,
    signal: failedEmpty
      ? {
        iconId: 'error',
        tone: 'danger',
        label: 'Load failed',
        headline: 'Pricing did not load',
        subhead: 'Try again to view pricing rules.',
      }
      : {
        iconId: option.id,
        tone: activeCount ? option.tone === 'success' ? 'clear' : option.tone : 'muted',
        label: option.label,
        headline: signalHeadline,
        subhead: 'Review platform fallbacks and facility prices. Select a facility before changing prices.',
      },
  };
};
