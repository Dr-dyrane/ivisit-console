// Count-only reuse of the canonical directory predicates. No rows, domain
// hydration, writes or new receiver. Route permission + current actor scope
// both have to agree before a request can be sent.
import { getCurrentUser } from './authService';
import { getHospitalExactCount } from './hospitals/pageQueries';
import { getEmergencyPageExactCount } from './emergency/listQueries';
import { getAmbulanceExactCount } from './ambulances/pageQueries';
import { getDoctorExactCount } from './doctorsService';
import { getVisitHistoryExactCount } from './visits/pageQueries';
import { getScheduledVisitExactCount } from './visits/scheduledQueries';
import { scheduledCareRelease } from '../config/scheduledCareRelease';
import { getUserExactCount } from './profiles/usersPageRead';
import { getWalletNavigationCount } from './wallet/pageData';
import { getInsuranceNavigationCount } from './insurance/policyProjection';
import { getHealthNewsExactCount } from './health-news/pageQueries';
import { getSupportTicketExactCount } from './support-tickets/pageQueries';
import { getOrganizationNavigationCount } from './organizationsService';
import { exactSubscriberCount } from './subscriptions/pageQueries';
import { getPricingFamilyExactCount, loadOrganizationHospitals } from './pricing/projectionQueries';
import { exactRowCount } from '../config/rowSemantics';
import { throwIfQueryAborted } from './queryAbort';

const management = ['admin','org_admin'];
const adminOnly = ['admin'];
const operator = ['admin','org_admin','dispatcher','provider'];
export const NAVIGATION_COUNT_ROUTES = Object.freeze({
  '/hospitals': { key: 'hospitals', roles: management, read: (user, signal) =>
    getHospitalExactCount(user.role === 'admin' ? {} : {organization_id:user.organization_id}, true, signal) },
  '/emergencies': { key: 'emergency', roles: operator, read: (user, signal) =>
    getEmergencyPageExactCount({}, user, signal) },
  '/ambulances': { key: 'ambulances', roles: management, read: getAmbulanceExactCount },
  '/doctors': { key: 'doctors', roles: management, read: (user, signal) => getDoctorExactCount({}, user, true, signal) },
  '/visits': { key:'visits',roles:['admin','org_admin','provider'], read: async (user,signal) => {
    const counts = await Promise.all([getVisitHistoryExactCount(user,signal),
      ...(scheduledCareRelease.scheduledVisitReads ? [getScheduledVisitExactCount(user,signal)] : [])]);
    if (counts.some(count=>exactRowCount(count)===null)) throw new Error('Visit count unavailable');
    return counts.reduce((total,count)=>total+count,0);
  }},
  '/users': { key: 'profiles', roles: management, read: user => getUserExactCount({}, user, {}) },
  '/organizations': { key: 'organizations', roles: adminOnly, read: getOrganizationNavigationCount },
  '/support-tickets': { key: 'support', roles: operator, read: (user, signal) => getSupportTicketExactCount({}, true, user, signal) },
  '/wallet': { key: 'wallet', roles: management, read: getWalletNavigationCount },
  '/insurance': { key: 'insurance', roles: adminOnly, read: getInsuranceNavigationCount },
  '/health-news': { key: 'healthNews', roles: management, read: (_user, signal) => getHealthNewsExactCount({}, true, signal) },
  '/subscriptions': { key: 'subscriptions', roles: adminOnly, read: () => exactSubscriberCount({}) },
  '/pricing': { key: 'pricing', roles: management, read: async (user, signal) => {
    const organizationId = user.role === 'admin' ? null : user.organization_id;
    const hospitals = await loadOrganizationHospitals(organizationId);
    throwIfQueryAborted(signal);
    const context = {organizationId, hospitalIds:hospitals.map(h=>h.id), searchTerm:'', facilitySearchIds:[]};
    const counts = await Promise.all(['service','room'].map(family=>getPricingFamilyExactCount(context,family)));
    if (counts.some(count=>exactRowCount(count)===null)) throw new Error('Pricing count unavailable');
    return counts.reduce((sum,count)=>sum+count,0);
  }},
});

export function getNavigationCountRoutes(scope, allowedPaths = []) {
  if (!scope) return [];
  const [,id,role,providerType,organization] = JSON.parse(scope);
  if (!id || (['org_admin','dispatcher'].includes(role) && !organization)) return [];
  return allowedPaths.filter(path => NAVIGATION_COUNT_ROUTES[path]?.roles.includes(role) &&
    !(path === '/visits' && role === 'provider' && ['driver','paramedic','ambulance','ambulance_service'].includes(providerType)));
}

export async function readScopedNavigationCount(path, scope, signal) {
  const entry = NAVIGATION_COUNT_ROUTES[path];
  if (!scope || !getNavigationCountRoutes(scope,[path]).length) throw new Error('Count scope unavailable');
  const [,id,role,providerType,organization] = JSON.parse(scope);
  throwIfQueryAborted(signal);
  const user = await getCurrentUser({quiet:true});
  throwIfQueryAborted(signal);
  if (!user || user.id !== id || user.role !== role || (user.provider_type || '') !== providerType ||
      (user.organization_id || '') !== organization) throw new Error('Count actor changed');
  // Hospital-based route predicates require the same resolved facility scope
  // as the page itself; never treat an unresolved organization as platform-wide.
  if (['org_admin','dispatcher'].includes(role) && (!user.organization_id ||
      !Array.isArray(user.hospital_ids))) throw new Error('Count organization unavailable');
  const count = await entry.read(user, signal);
  throwIfQueryAborted(signal);
  if (exactRowCount(count) === null) throw new Error('Exact count unavailable');
  return count;
}
