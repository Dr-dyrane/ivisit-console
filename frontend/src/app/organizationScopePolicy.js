// Organization drill-ins are a view filter, never an authorization grant.
export const ORGANIZATION_QUERY_PARAM = 'organizationId';
export const isOrganizationUuid = value => typeof value === 'string' &&
  /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value) &&
  value !== '00000000-0000-0000-0000-000000000000';
export const canScopeOrganization = (actor, organizationId) =>
  Boolean(actor?.id && actor.is_active !== false && isOrganizationUuid(organizationId) &&
    (actor.role === 'admin' || (actor.role === 'org_admin' &&
      String(actor.organization_id || '').toLowerCase() === organizationId.toLowerCase())));
export const requireOrganizationScope = (actor, organizationId) => {
  if (organizationId == null) return null;
  if (!canScopeOrganization(actor, organizationId)) throw new Error('Organization unavailable in this workspace.');
  return organizationId.toLowerCase();
};
export const organizationRouteScope = (search, actor, pathname) => {
  const params = new URLSearchParams(search);
  if (!params.has(ORGANIZATION_QUERY_PARAM)) return {kind:'generic'};
  const values = params.getAll(ORGANIZATION_QUERY_PARAM);
  const id = values[0];
  const allowed = {
    '/hospitals': {},
    '/verification': {queue:'organizations'},
    '/users': {role:'provider'},
    '/doctors': {copilot:'schedule'},
  }[pathname];
  // A filtered readiness handoff cannot simultaneously open an unrelated record or operation.
  if (!allowed || values.length !== 1 || !canScopeOrganization(actor,id) ||
      [...params.keys()].some(key => key !== ORGANIZATION_QUERY_PARAM &&
        (!Object.prototype.hasOwnProperty.call(allowed,key) || params.getAll(key).length!==1 || params.get(key)!==allowed[key]))) {
    return {kind:'denied'};
  }
  return {kind:'scoped', organizationId:id.toLowerCase()};
};
export const scopedOrganizationDestination = (destination, organizationId) => {
  const [path,search] = destination.split('?');
  const params = new URLSearchParams(search);
  params.set(ORGANIZATION_QUERY_PARAM,organizationId);
  return path + '?' + params.toString();
};
