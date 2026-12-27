import { HelpCircle, Building2, Hospital, Ambulance, Stethoscope } from 'lucide-react';
import {
  getApprovalIcon,
  getApprovalLabel,
  getApprovalStatusKey,
  getApprovalToneClass,
} from '../../../constants/verificationStatus';
import { isDemoOrganization } from '../../../utils/demoProvenance';

export const ORGANIZATION_COMMAND_UNAVAILABLE_MESSAGE = 'Organization changes are not available from this page.';

export const ORGANIZATION_PAGE_SIZE = 20;

export const ORGANIZATION_DEFAULT_FILTERS = Object.freeze({ search: '' });

export const ORGANIZATION_DEFAULT_SORT = Object.freeze({
  key: 'created_at',
  direction: 'desc',
});

export const ORGANIZATION_FILTER_SCHEMA = Object.freeze([
  {
    key: 'search',
    type: 'text',
    label: 'Search',
    placeholder: 'Search registry by name, email or Stripe ID',
  },
  {key:'kpiFilter',type:'select',label:'Payout position',options:[
    {value:'all',label:'Registry',tone:'primary',color:'hsl(204 94% 38%)'},
    {value:'funded',label:'Funded',tone:'success',color:'hsl(162 94% 24%)'},
    {value:'payout_gap',label:'Payout gap',tone:'warning',color:'hsl(38 92% 50%)'},
  ]},
]);

const ORGANIZATION_COUNT_KEYS = Object.freeze({
  all: 'total',
  funded: 'funded',
  payout_gap: 'payoutGap',
});

export const normalizeOrganizationCount = (value, fallback = 0) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

export const isOrganizationFunded = (organization) => (
  !isDemoOrganization(organization)
  && Number(organization?.wallet_balance || 0) > 0
);

export const hasActiveOrganizationFilters = (filters = {}, kpiFilter = 'all') => Boolean(
  filters.search || (kpiFilter && kpiFilter !== 'all')
);

export const getOrganizationStateCount = ({ id, stats }) => {
  const stateId = ORGANIZATION_COUNT_KEYS[id] ? id : 'all';
  const count = stats?.[ORGANIZATION_COUNT_KEYS[stateId]];
  return Number.isSafeInteger(count) && count >= 0 ? count : null;
};

export const getOrganizationIdentity = (organization) => {
  const type = String(organization?.organization_type || '').toLowerCase();
  if (type === 'hospital') return { icon: Hospital, tone: 'primary' };
  if (type === 'clinic') return { icon: Stethoscope, tone: 'active' };
  if (type === 'ambulance_service') return { icon: Ambulance, tone: 'active' };
  return { icon: Building2, tone: 'muted' };
};

export const getOrganizationGroup = (organization) =>
  isDemoOrganization(organization) ? 'demo' : isOrganizationFunded(organization) ? 'funded' : 'payout_gap';

export const buildOrganizationQueryFilter = ({
  filters,
  kpiFilter,
  itemsPerPage,
  offset,
  sortConfig,
}) => ({
  search: filters.search,
  kpiFilter,
  limit: itemsPerPage,
  offset,
  sortKey: sortConfig.key,
  sortDirection: sortConfig.direction,
  quiet: true,
});

export const buildOrganizationsPanelContext = ({
  stats,
  organizations,
  focusedOrganization,
  totalCount,
  loading,
  errorMessage,
  currentState,
}) => {
  const rows = Array.isArray(organizations) ? organizations : [];

  return {
    stats: stats || {},
    recent: rows.slice(0, 4),
    focused: focusedOrganization,
    count: totalCount ?? null,
    loading,
    errorMessage,
    currentState,
    canManage: false,
  };
};

export const buildOrganizationAnalytics = (stats) => ({
  total: stats?.total ?? null,
  funded: stats?.funded ?? null,
  payoutGap: stats?.payoutGap ?? null,
  byCategory: {
    funded: stats?.funded ?? null,
    payoutGap: stats?.payoutGap ?? null,
  },
});

export const formatOrganizationDate = (value) => {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
};

// organizations.organization_type is the real column (types/database.ts); the old
// row.type / row.org_type reads were dead. Honest null: absent value reads Unknown.
export const formatOrganizationType = (value) => {
  const text = String(value ?? '').trim();
  if (!text) return 'Unknown';
  return text.replace(/_/g, ' ').replace(/\b\w/g, (character) => character.toUpperCase());
};

// ADOPT-27: the read now carries organization_wallets.currency for each row, so the
// amount renders in the row's own currency code. Missing balances are unavailable;
// missing currency is explicitly unknown, not presumed USD.
export const formatOrganizationWallet = (value, currency) => {
  if (value == null || value === '') return 'Not available';
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return 'Not available';
  const code = typeof currency === 'string' ? currency.trim().toUpperCase() : '';
  if (code) return `${code} ${numeric.toLocaleString()}`;
  return `${numeric.toLocaleString()} (currency unknown)`;
};

export const formatOrganizationWalletForRow = (organization) => (
  isDemoOrganization(organization)
    ? 'Simulated'
    : formatOrganizationWallet(
        organization?.wallet_balance,
        organization?.wallet_currency,
      )
);

export const getOrganizationProvenanceMeta = (organization) => (
  isDemoOrganization(organization)
    ? {
        demo: true,
        label: 'Demo coverage',
        shortLabel: 'Demo',
        tone: 'bg-sky-500/10 text-sky-700 dark:text-sky-200',
      }
    : {
        demo: false,
        label: 'Operational',
        shortLabel: 'Live',
        tone: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200',
      }
);

export const getOrganizationStatusMeta = (isActive) => (isActive
  ? { label: 'Active', tone: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200' }
  : { label: 'Inactive', tone: 'bg-foreground/[0.055] text-muted-foreground dark:bg-white/[0.06]' });

// ADOPT-26: organizations.verification_status is a real, live gate -- NOT NULL enum
// (pending|verified|rejected, migration 20260219000200), populated by the onboarding
// RPC ('pending' for self-service registrations, backfilled 'verified' for legacy rows)
// and consumed by dispatch (org resolution requires verification_status = 'verified').
// Reuse the single approvals vocabulary (constants/verificationStatus.js) so tone and
// label cannot drift from the Approvals queues. Honest null: an absent value renders
// Unknown instead of a fabricated Pending.
export const getOrganizationVerificationMeta = (organization) => {
  const raw = String(organization?.verification_status ?? '').trim();
  if (!raw) {
    return {
      key: 'unknown',
      label: 'Unknown',
      tone: 'bg-foreground/[0.055] text-muted-foreground dark:bg-white/[0.06]',
      icon: HelpCircle,
    };
  }
  const key = getApprovalStatusKey(organization, 'organizations');
  return {
    key,
    label: getApprovalLabel(key),
    tone: getApprovalToneClass(key),
    icon: getApprovalIcon(key),
  };
};
