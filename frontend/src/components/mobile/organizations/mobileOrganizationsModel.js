import { formatOrganizationWallet, formatOrganizationWalletForRow, getOrganizationStateCount, getOrganizationVerificationMeta } from '../../pages/organizations/organizationPageModel';
import { isDemoOrganization } from '../../../utils/demoProvenance';

export const metricValue = (value, fallback = 0) => {
  const numeric = Number(value);
  return Number.isFinite(numeric) ? numeric : fallback;
};

export const isFundedOrganization = (organization) => (
  !isDemoOrganization(organization)
  && Number(organization?.wallet_balance || 0) > 0
);

export const formatMobileOrganizationWallet = formatOrganizationWallet;
export const formatMobileOrganizationWalletForRow = formatOrganizationWalletForRow;

export const formatMobileOrganizationDate = (value) => {
  if (!value) return 'Not available';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Not available';
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
};

export const getMobileOrganizationPill = (organization) => {
  if (isDemoOrganization(organization)) {
    return {
      label: 'Demo',
      className: 'bg-sky-500/10 text-sky-700 dark:text-sky-200',
      dataStatus: 'demo',
    };
  }

  const verification = getOrganizationVerificationMeta(organization);
  return { label: verification.label, className: verification.tone, dataStatus: verification.key };
};

export const getOrganizationReadinessLabel = (key) => (
  key === 'demo' ? 'Demo coverage' : key === 'funded' ? 'Funded' : 'Payout gap'
);

export const hasActiveMobileOrganizationFilters = (filters = {}) => Boolean(
  filters.search || (filters.kpiFilter && filters.kpiFilter !== 'all')
);

export const buildMobileOrganizationKpis = (statistics, sourceOrganizations) => [
  {
    id: 'all',
    label: 'Registry',
    value: getOrganizationStateCount({id:'all',stats:statistics}),
    color: 'hsl(var(--muted-foreground))',
  },
  {
    id: 'funded',
    label: 'Funded',
    value: getOrganizationStateCount({id:'funded',stats:statistics}),
    color: 'hsl(162 94% 24%)',
  },
  {
    id: 'payout_gap',
    label: 'Payout gap',
    value: getOrganizationStateCount({id:'payout_gap',stats:statistics}),
    color: 'hsl(38 92% 50%)',
  },
];

export const getMobileOrganizationScopeCount = ({
  activeKpi,
  statistics,
  sourceOrganizations,
}) => {
  if (activeKpi === 'funded') return getOrganizationStateCount({id:'funded',stats:statistics});
  if (activeKpi === 'payout_gap') return getOrganizationStateCount({id:'payout_gap',stats:statistics});
  return getOrganizationStateCount({id:'all',stats:statistics});
};
