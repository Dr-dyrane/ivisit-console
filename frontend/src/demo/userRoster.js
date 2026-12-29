// A roster belongs to one in-memory scenario, outside its queryable tables.
// Never project these entries into profiles, staff, assignments or Auth.
const rosters = new WeakMap();
const unavailable = 'This pending person is unavailable.';
const normalize = value => typeof value === 'string' ? value.trim().toLowerCase() : '';
export const validPendingEmail = address => address.length <= 80 &&
  /^[a-z0-9_+-]+(?:\.[a-z0-9_+-]+)*@example\.invalid$/i.test(address);
const draftFields = new Set(['name', 'email', 'organizationId', 'intendedRole', 'providerType']);

// Match the visible Invite choices. Intent is descriptive and never grants access.
const options = entries => Object.freeze(entries.map(([value, label]) => Object.freeze({ value, label })));
const organizationRoles = options([
  ['viewer', 'Viewer'],
  ['provider', 'Provider'],
  ['dispatcher', 'Dispatcher'],
]);
const platformRoles = Object.freeze([
  ...organizationRoles,
  ...options([['org_admin', 'Organization admin'], ['sponsor', 'Sponsor']]),
]);
export const intendedRoleOptions = platform => platform === true ? platformRoles : organizationRoles;
export const providerTypeOptions = options([
  ['doctor', 'Doctor'],
  ['driver', 'Driver'],
  ['paramedic', 'Paramedic'],
  ['ambulance_service', 'Ambulance service'],
  ['pharmacy', 'Pharmacy'],
  ['clinic', 'Clinic'],
]);

export function createDemoRoster(scenario, actor, localReview) {
  const { owner, tables } = scenario;
  if (localReview !== true || !owner || !actor?.id || actor.is_active !== true ||
      !['admin', 'org_admin'].includes(actor.role) || !Array.isArray(tables?.profiles) ||
      !Array.isArray(tables.organizations) || !Array.isArray(tables.doctors)) return null;

  const platform = actor.role === 'admin';
  const { id: actorId, role, organization_id: actorOrg } = actor;
  // recoveredDemoStore projects the current persona first. Earlier personas
  // remain in the directory and must never authorize a fresh handle.
  const authorized = () => {
    const current = tables.profiles[0];
    return scenario.owner === owner && scenario.tables === tables &&
      current?.id === actorId && current.is_active === true &&
      current.role === role && current.organization_id === actorOrg;
  };
  const organizations = () => !authorized() ? [] : tables.organizations
    .filter(org => org.id && org.is_active === true && (platform || org.id === actorOrg))
    .map(({ id, name }) => ({ id, name }));
  if (!organizations().length) return null;

  if (!rosters.has(scenario)) rosters.set(scenario, { entries: new Map(), next: 1 });
  const roster = rosters.get(scenario);
  const allowsRole = value => intendedRoleOptions(platform).some(option => option.value === value);
  const allowsOrganization = id => organizations().some(org => org.id === id);
  const inScope = entry => allowsRole(entry.intendedRole) && allowsOrganization(entry.organizationId);
  const requireEntry = id => {
    const entry = roster.entries.get(id);
    if (!entry || !inScope(entry)) throw new Error(unavailable);
    return entry;
  };

  return {
    platform,
    organizations,
    list: () => [...roster.entries.values()].filter(inScope),
    save(draft, id = null) {
      const previous = id === null ? null : requireEntry(id);
      const { name, email, organizationId, intendedRole, providerType } = draft;
      if (!allowsOrganization(organizationId) || (previous && previous.organizationId !== organizationId)) {
        throw new Error('Choose an available organization.');
      }
      if (Object.keys(draft).some(key => !draftFields.has(key) && !(key === 'id' && previous && draft.id === id))) {
        throw new Error('Use only the pending person fields.');
      }
      if (!allowsRole(intendedRole)) throw new Error('Choose an available intended role.');
      if (intendedRole === 'provider'
        ? !providerTypeOptions.some(option => option.value === providerType)
        : providerType !== '') throw new Error('Check the provider type for this role.');
      const fullName = typeof name === 'string' ? name.trim().replace(/\s+/g, ' ') : '';
      const address = normalize(email);
      if (!fullName || fullName.length > 80) throw new Error('Enter a demo name.');
      if (!validPendingEmail(address)) {
        throw new Error('Use a demo address ending in @example.invalid.');
      }
      if (tables.profiles.some(profile => normalize(profile.email) === address) ||
          tables.doctors.some(doctor => normalize(doctor.email) === address) ||
          [...roster.entries.values()].some(row => row.id !== id && row.email === address)) {
        throw new Error('This demo address is already in use.');
      }
      const key = previous?.id ?? `roster-${roster.next++}`;
      const entry = Object.freeze({ id: key, name: fullName, email: address, organizationId, intendedRole, providerType });
      roster.entries.set(key, entry);
      return entry;
    },
    remove(id) {
      requireEntry(id);
      roster.entries.delete(id);
    },
  };
}
