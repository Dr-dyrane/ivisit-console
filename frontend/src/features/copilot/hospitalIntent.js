// Navigation intent only: authority still belongs to the hospital route and its RLS.
const sections = new Set(['beds', 'pricing', 'fleet']);
export function getHospitalOperatorScope(profile) {
  const scope = profile?.organization_scope;
  if (profile?.role !== 'org_admin' || scope?.state !== 'ready' ||
      !scope.organizationId || scope.organizationId !== profile.organization_id) return null;
  const ids = [...new Set((Array.isArray(scope.facilityIds) ? scope.facilityIds : []).filter(id => typeof id === 'string' && id))];
  return ids.length ? { organizationId: scope.organizationId, facilityIds: ids } : null;
}
export function getHospitalCopilotIntent(profile, search) {
  const scope = getHospitalOperatorScope(profile);
  const section = new URLSearchParams(search).get('copilot');
  return scope && sections.has(section) ? { ...scope, section, hospitalId: scope.facilityIds.length === 1 ? scope.facilityIds[0] : null } : null;
}
