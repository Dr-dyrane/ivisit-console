// Approval reads must be tenant-scoped even where public directory RLS permits
// discovery. This is an additional client projection fence, not an authorization
// grant; all decisions remain enforced by existing server receivers.
import { requireOrganizationScope } from '../app/organizationScopePolicy';
export const verificationReadScope = (user,selectedOrganizationId=null) => {
  if (!user?.id || !['admin', 'org_admin'].includes(user.role)) return null;
  if (user.role === 'org_admin' && !user.organization_id) return null;
  return { actorId: user.id, role: user.role, organizationId: requireOrganizationScope(user,selectedOrganizationId) || (user.role === 'org_admin' ? user.organization_id : null) };
};

// profiles SELECT permits the owner or platform administrator only.
export const canReadProviderApprovals = (scope) => scope?.role === 'admin';

export const verificationSearchTerm = (value) => String(value || '').trim().replace(/[,%()_*]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);

export const verificationDateBounds = (value) => {
  if (!value || typeof value !== 'object') return {};
  const day = (raw) => typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw) && !Number.isNaN(Date.parse(raw)) && new Date(raw).toISOString().slice(0, 10) === raw;
  const start = day(value.start) ? new Date(value.start).toISOString() : null;
  const end = day(value.end) ? new Date(Date.parse(value.end) + 86400000).toISOString() : null;
  return { start, end };
};

export const applyVerificationReadScope = (query, scope, { search, searchColumns = [], providerType, createdAt } = {}) => {
  if (!scope) throw new Error('Approval scope unavailable');
  if (scope.organizationId) query = query.eq('organization_id', scope.organizationId);
  if (providerType) query = query.eq('provider_type', providerType);
  const term = verificationSearchTerm(search);
  if (term && searchColumns.length) query = query.or(searchColumns.map(column => column + '.ilike.%' + term + '%').join(','));
  const { start, end } = verificationDateBounds(createdAt);
  if (start) query = query.gte('created_at', start);
  if (end) query = query.lt('created_at', end);
  return query;
};

export const verifiedCount = (count) => Number.isSafeInteger(count) && count >= 0 ? count : null;
