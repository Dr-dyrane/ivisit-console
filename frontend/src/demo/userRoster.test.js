import { createIsolatedDemoStore } from './recoveredDemoStore';
import { createDemoRoster } from './userRoster';

const session = (role, scenario = {}) => {
  const store = createIsolatedDemoStore(role, { scenario, isolatePersonas: true });
  const roster = createDemoRoster(scenario, store.profile, true);
  return { store, roster, scenario };
};
const alex = { intendedRole: 'viewer', providerType: '', name: 'Alex Demo', email: 'alex@example.invalid' };

test.each(['dispatcher', 'doctor', 'driver', 'paramedic', 'ambulance', 'ambulance_service',
  'pharmacy', 'clinic', 'viewer', 'patient', 'sponsor', 'org_unlinked', 'org_empty', 'onboarding_fresh'])(
  'no roster capability for %s', role => expect(session(role).roster).toBeNull()
);

test('fails closed outside local review, with inactive identity or without an active organization', () => {
  const { store, scenario, roster } = session('org_admin');
  expect(createDemoRoster(scenario, store.profile, false)).toBeNull();
  expect(createDemoRoster(scenario, { ...store.profile, is_active: false }, true)).toBeNull();
  scenario.tables.organizations[0].is_active = false;
  expect(createDemoRoster(scenario, store.profile, true)).toBeNull();
  expect(() => roster.save({ ...alex, organizationId: store.profile.organization_id })).toThrow();
});

test('direct CRUD only persists roster fields, never an identity, permission, invitation or assignment', () => {
  const { store, scenario, roster } = session('org_admin');
  const before = JSON.stringify([store.user, store.profile, scenario.tables]);
  const organizationId = store.profile.organization_id;
  expect(() => roster.save({ ...alex, organizationId, role: 'admin', provider_type: 'driver',
    bvn_verified: true, profile_id: store.profile.id, is_active: true, id: store.user.id })).toThrow(/fields/);
  const entry = roster.save({ ...alex, organizationId });
  expect(entry).toEqual({ ...alex, organizationId, id: expect.stringMatching(/^roster-/) });
  expect(Object.isFrozen(entry)).toBe(true);
  expect(roster.list()).toEqual([entry]);
  expect(JSON.stringify([store.user, store.profile, scenario.tables])).toBe(before);
  const updated = roster.save({ ...entry, name: ' Alex   Updated ' }, entry.id);
  expect(updated).toEqual({ ...entry, name: 'Alex Updated' });
  roster.remove(entry.id);
  expect(roster.list()).toEqual([]);
  expect(() => roster.save(entry, entry.id)).toThrow();
  expect(() => roster.remove(entry.id)).toThrow();
  expect(JSON.stringify([store.user, store.profile, scenario.tables])).toBe(before);
});

test('rejects malformed, duplicate and seeded addresses on create and edit, then allows correction', () => {
  const { store, roster } = session('org_admin');
  const data = { ...alex, organizationId: store.profile.organization_id };
  expect(() => roster.save({ ...data, name: '  ' })).toThrow();
  expect(() => roster.save({ ...data, email: 'alex@example.org' })).toThrow();
  expect(() => roster.save({ ...data, email: ' DEMO-52@EXAMPLE.INVALID ' })).toThrow(/already/);
  const first = roster.save({ ...data, email: ' Alex@EXAMPLE.invalid ' });
  expect(first.email).toBe(alex.email);
  expect(() => roster.save(data)).toThrow(/already/);
  const other = roster.save({ ...data, email: 'other@example.invalid' });
  expect(() => roster.save(data, other.id)).toThrow(/already/);
  expect(roster.list()).toEqual([first, other]);
});

test('admin chooses active org, org admin cannot read, move, create, edit or remove across scopes', () => {
  const { scenario, roster: platform } = session('admin');
  const own = platform.organizations()[0].id;
  const foreign = '00000000-1111-4000-8000-000000000092';
  scenario.tables.organizations.push({ id: foreign, name: 'Second Demo', is_active: true });
  expect(() => platform.save(alex)).toThrow();
  const outside = platform.save({ ...alex, organizationId: foreign });
  const inside = platform.save({ ...alex, email: 'own@example.invalid', organizationId: own });
  expect(() => platform.save({ ...inside, organizationId: foreign }, inside.id)).toThrow();
  const { roster: org } = session('org_admin', scenario);
  expect(org.organizations().map(row => row.id)).toEqual([own]);
  expect(org.list()).toEqual([inside]);
  expect(() => org.save(outside)).toThrow(/organization/);
  expect(() => org.save(inside, outside.id)).toThrow(/unavailable/);
  expect(() => org.remove(outside.id)).toThrow(/unavailable/);
  expect(session('admin', scenario).roster.list()).toEqual([outside, inside]);
});

test('role changes preserve entries, deactivate revokes old handles and a fresh scenario resets', () => {
  const { roster, store, scenario } = session('org_admin');
  const entry = roster.save({ ...alex, organizationId: store.profile.organization_id });
  store.deactivate();
  expect(roster.list()).toEqual([]);
  expect(() => roster.save(entry)).toThrow();
  expect(() => roster.remove(entry.id)).toThrow();
  expect(session('dispatcher', scenario).roster).toBeNull();
  expect(createDemoRoster(scenario, store.profile, true)).toBeNull();
  expect(session('admin', scenario).roster.list()).toEqual([entry]);
  expect(session('org_admin').roster.list()).toEqual([]);
});

test.each(['admin', 'org_admin'])('%s can record only permitted intentions without downstream writes', actor => {
  const { roster, scenario, store } = session(actor);
  const organizationId = roster.organizations()[0].id;
  const data = { ...alex, organizationId };
  const before = JSON.stringify([store.user, store.profile, scenario.tables]);
  const types = ['driver', 'doctor', 'paramedic', 'clinic', 'ambulance_service', 'pharmacy'];
  const privileged = ['org_admin', 'sponsor'];
  const roles = ['viewer', 'dispatcher', ...(actor === 'admin' ? privileged : [])];
  for (const intent of [
    ...roles.map(intendedRole => ({ intendedRole })),
    ...types.map(providerType => ({ intendedRole: 'provider', providerType })),
  ]) {
    const entry = roster.save({ ...data, ...intent });
    expect(entry).toMatchObject(intent);
    expect(JSON.stringify([store.user, store.profile, scenario.tables])).toBe(before);
    roster.remove(entry.id);
  }
  for (const intendedRole of ['admin', 'patient', 'provider', 'driver', '', ...(actor === 'admin' ? [] : privileged)]) {
    expect(() => roster.save({ ...data, intendedRole })).toThrow();
  }
  for (const extra of [{ providerType: 'driver' }, { intendedRole: 'provider', providerType: 'owner' },
    { profile_id: store.profile.id }, { role: 'provider' }, { is_active: true }, { id: 'roster-100' }]) {
    expect(() => roster.save({ ...data, ...extra })).toThrow();
  }
  expect(roster.list()).toEqual([]);
  expect(JSON.stringify([store.user, store.profile, scenario.tables])).toBe(before);
});

test('clinical collisions, inactive actors and higher-scope records fail closed', () => {
  const { scenario, roster } = session('admin');
  const data = { ...alex, organizationId: roster.organizations()[0].id };
  scenario.tables.doctors.push({ email: ' Alex@EXAMPLE.invalid ' });
  expect(() => roster.save(data)).toThrow(/already/);
  const special = roster.save({ ...data, email: 'admin@example.invalid', intendedRole: 'org_admin' });
  const { roster: org, store } = session('org_admin', scenario);
  expect(org.list()).toEqual([]);
  expect(() => org.remove(special.id)).toThrow();
  expect(() => org.save(data, special.id)).toThrow();
  const own = org.save({ ...data, email: 'own@example.invalid' });
  const actor = scenario.tables.profiles.find(row => row.id === store.profile.id);
  actor.role = 'dispatcher';
  expect(org.organizations()).toEqual([]);
  expect(() => org.remove(own.id)).toThrow();
  actor.role = 'org_admin';
  actor.is_active = false;
  expect(org.list()).toEqual([]);
  expect(() => org.save(own, own.id)).toThrow();
});
