import { eligibleDemoDriver } from './fleetReadinessFixture';

// One browser document, one in-memory scenario. No auth, invitation, storage or live RPC.
export function createCleanStart() {
  const tables = {};
  for (const name of [
    'organizations', 'hospitals', 'organization_verification_documents', 'organization_facility_claims',
    'profiles', 'doctors', 'doctor_schedules', 'ambulances', 'ambulance_staff_assignments',
    'ambulance_responder_staffing', 'ambulance_responder_staffings', 'emergency_requests',
    'emergency_responder_assignments', 'visits', 'payments', 'notifications', 'service_pricing',
    'room_pricing', 'search_history', 'search_selections', 'support_tickets',
    'organization_wallets', 'ivisit_main_wallet', 'wallet_ledger',
  ]) tables[name] = [];
  // The synthetic transport and readiness readback use different names for
  // the same staffing relation, as in the prefilled Demo.
  tables.ambulance_responder_staffing = tables.ambulance_staff_assignments;
  tables.ambulance_responder_staffings = tables.ambulance_staff_assignments;
  return { cleanStart: true, actors: new Map(), tables };
}

export function demoActorId(scenario, role) {
  if (!scenario.actors.has(role)) scenario.actors.set(role, crypto.randomUUID());
  return scenario.actors.get(role);
}

export function cleanOrganization(scenario, actor) {
  return scenario.tables.organizations.find(row => row.org_admin_id === actor.id && actor.role === 'org_admin');
}

export function cleanScope(scenario, actor) {
  const org = cleanOrganization(scenario, actor);
  const facilities = org ? scenario.tables.hospitals.filter(h => h.organization_id === org.id && !h.retired_at) : [];
  return {
    state: org ? 'ready' : 'missing_org',
    organizationId: org?.id || null,
    organizationDisplayId: org?.display_id || null,
    facilityIds: facilities.map(row => row.id),
    primaryFacilityId: facilities[0]?.id || null,
    verificationStatus: org?.verification_status || null,
    walletInitialized: false,
  };
}

export function cleanSetup(scenario, actor, active) {
  const { tables } = scenario;
  const rows = tables.organizations;
  const organization = actor.role === 'admin' ? rows[0] : cleanOrganization(scenario, actor);
  return {
    organization: organization && {id:organization.id, name:organization.name, status:organization.verification_status},
    // Check the current in-memory owner and full tables, never a filtered page.
    canDeferFirstUnit(stationId, orgId) {
      if (!active() || scenario.cleanStart !== true || scenario.tables !== tables ||
          !stationId || !orgId || !actor.id || tables.profiles.find(p => p.id === actor.id) !== actor ||
          actor.role !== 'org_admin' || actor.is_active !== true || actor.staff_departed_at ||
          actor.organization_id !== orgId || cleanOrganization(scenario, actor) !== organization ||
          organization?.id !== orgId || organization.is_active !== true ||
          organization.verification_status !== 'verified') return false;
      const { hospitals, ambulances, profiles } = scenario.tables;
      return hospitals.some(h => h.id === stationId && h.organization_id === orgId &&
          h.verified === true && h.verification_status === 'verified' && !h.retired_at) &&
        !ambulances.some(unit => unit.hospital_id === stationId) &&
        !profiles.some(profile => eligibleDemoDriver(profile, orgId));
    },
    create(name) {
      const trimmed = typeof name === 'string' ? name.trim() : '';
      if (!active() || actor.role !== 'org_admin' || !actor.is_active || rows.length ||
          trimmed.length < 2 || trimmed.length > 80) return false;
      const now = new Date().toISOString();
      const id = crypto.randomUUID();
      rows.push({
        id, display_id:'ORG-DEMO-' + id.slice(0, 8), name:trimmed, type:'hospital',
        org_admin_id:actor.id, verification_status:'pending', is_active:false,
        is_demo:true, created_at:now, updated_at:now,
      });
      actor.organization_id = id;
      return true;
    },
    approve(id) {
      if (!active() || actor.role !== 'admin' || !actor.is_active || !organization ||
          organization.id !== id || organization.verification_status !== 'pending') return false;
      Object.assign(organization, {verification_status:'verified', is_active:true, updated_at:new Date().toISOString()});
      return true;
    },
  };
}

// Organization rows themselves do not have organization_id. Never use the generic
// "unscoped = visible" fallback for them or for the synthetic operator identities.
export function cleanRows(table, rows, actor) {
  if (actor.role === 'admin') return rows;
  if (table === 'organizations') return rows.filter(row => row.id === actor.organization_id && row.org_admin_id === actor.id);
  if (table === 'profiles') return rows.filter(row => row.id === actor.id);
  if (['hospitals','organization_facility_claims','organization_verification_documents'].includes(table)) {
    return rows.filter(row => actor.role === 'org_admin' && actor.organization_id && row.organization_id === actor.organization_id);
  }
  return rows;
}
