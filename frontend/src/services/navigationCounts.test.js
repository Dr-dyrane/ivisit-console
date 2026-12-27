import { getNavigationCountRoutes, readScopedNavigationCount } from './navigationCounts';
import { getWalletNavigationCount } from './wallet/pageData';
import { getInsuranceNavigationCount } from './insurance/policyProjection';
import { getHealthNewsExactCount } from './health-news/pageQueries';
import { getCurrentUser } from './authService';
import { getVisitHistoryExactCount } from './visits/pageQueries';
import { getScheduledVisitExactCount } from './visits/scheduledQueries';
import { scheduledCareRelease } from '../config/scheduledCareRelease';
jest.mock('./visits/pageQueries',()=>({getVisitHistoryExactCount:jest.fn()}));
jest.mock('./visits/scheduledQueries',()=>({getScheduledVisitExactCount:jest.fn()}));
jest.mock('../config/scheduledCareRelease',()=>({scheduledCareRelease:{scheduledVisitReads:false}}));
import { getHospitalExactCount } from './hospitals/pageQueries';
import { getEmergencyPageExactCount } from './emergency/listQueries';
import { getPricingFamilyExactCount,loadOrganizationHospitals } from './pricing/projectionQueries';
jest.mock('./authService',()=>({getCurrentUser:jest.fn()}));
jest.mock('./hospitals/pageQueries',()=>({getHospitalExactCount:jest.fn()}));
jest.mock('./emergency/listQueries',()=>({getEmergencyPageExactCount:jest.fn()}));
jest.mock('./ambulances/pageQueries',()=>({getAmbulanceExactCount:jest.fn()}));
jest.mock('./doctorsService',()=>({getDoctorExactCount:jest.fn()}));
jest.mock('./profiles/usersPageRead',()=>({getUserExactCount:jest.fn()}));
jest.mock('./wallet/pageData',()=>({getWalletNavigationCount:jest.fn()}));
jest.mock('./insurance/policyProjection',()=>({getInsuranceNavigationCount:jest.fn()}));
jest.mock('./health-news/pageQueries',()=>({getHealthNewsExactCount:jest.fn()}));
jest.mock('./support-tickets/pageQueries',()=>({getSupportTicketExactCount:jest.fn()}));
jest.mock('./organizationsService',()=>({getOrganizationNavigationCount:jest.fn()}));
jest.mock('./subscriptions/pageQueries',()=>({exactSubscriberCount:jest.fn()}));
jest.mock('./pricing/projectionQueries',()=>({getPricingFamilyExactCount:jest.fn(),loadOrganizationHospitals:jest.fn()}));
const scope=(role='admin',org='',id='first',mode='live')=>JSON.stringify([mode,id,role,'',org]);
const actor=(role='admin',org='',id='first')=>({id,role,organization_id:org||null,provider_type:null,hospital_ids:[]});
beforeEach(()=>jest.resetAllMocks());

test('counts require both route authority and role; unlinked organization cannot use a platform selector',()=>{
 const paths=['/','/hospitals','/emergencies','/pricing','/organizations','/subscriptions','/settings'];
 expect(getNavigationCountRoutes(scope(),paths)).toEqual(paths.slice(1,6));
 expect(getNavigationCountRoutes(scope('org_admin','org'),paths)).toEqual(['/hospitals','/emergencies','/pricing']);
 expect(getNavigationCountRoutes(scope('provider'),paths)).toEqual(['/emergencies']);
 expect(getNavigationCountRoutes(scope('org_admin'),paths)).toEqual([]);
 expect(getNavigationCountRoutes(null,paths)).toEqual([]);
});
test('existing scoped predicates receive exact actor; forged/changed actor never reaches count query',async()=>{
 getCurrentUser.mockResolvedValue(actor('org_admin','org'));
 getHospitalExactCount.mockResolvedValue(0);
 await expect(readScopedNavigationCount('/hospitals',scope('org_admin','org'))).resolves.toBe(0);
 expect(getHospitalExactCount).toHaveBeenCalledWith({organization_id:'org'},true,undefined);
 await expect(readScopedNavigationCount('/hospitals',scope('org_admin','other'))).rejects.toThrow('actor changed');
 await expect(readScopedNavigationCount('/organizations',scope('org_admin','org'))).rejects.toThrow('scope unavailable');
 expect(getHospitalExactCount).toHaveBeenCalledTimes(1);
});
test('pricing uses only canonical count-only family predicates with the scoped facilities and fallback',async()=>{
 getCurrentUser.mockResolvedValue(actor('org_admin','org'));
 loadOrganizationHospitals.mockResolvedValue([{id:'facility'}]);
 getPricingFamilyExactCount.mockResolvedValueOnce(3).mockResolvedValueOnce(2);
 await expect(readScopedNavigationCount('/pricing',scope('org_admin','org'))).resolves.toBe(5);
 expect(loadOrganizationHospitals).toHaveBeenCalledWith('org');
 expect(getPricingFamilyExactCount.mock.calls).toEqual(['service','room'].map(family=>[{organizationId:'org',hospitalIds:['facility'],searchTerm:'',facilitySearchIds:[]},family]));
});
test('unavailable count is never zero; cancellation and role changes cannot publish',async()=>{
 getCurrentUser.mockResolvedValue(actor());
 getEmergencyPageExactCount.mockResolvedValue(null);
 await expect(readScopedNavigationCount('/emergencies',scope())).rejects.toThrow('Exact count unavailable');
 const ctl=new AbortController();ctl.abort();
 await expect(readScopedNavigationCount('/emergencies',scope(),ctl.signal)).rejects.toBeDefined();
 expect(getEmergencyPageExactCount).toHaveBeenCalledTimes(1);
});

test('Visits count uses only admitted disjoint sources and hides an unavailable lane',async()=>{
  getCurrentUser.mockResolvedValue(actor('org_admin','org'));
  getVisitHistoryExactCount.mockResolvedValue(3);
  getScheduledVisitExactCount.mockResolvedValue(4);
  scheduledCareRelease.scheduledVisitReads=false;
  await expect(readScopedNavigationCount('/visits',scope('org_admin','org'))).resolves.toBe(3);
  expect(getScheduledVisitExactCount).not.toHaveBeenCalled();
  scheduledCareRelease.scheduledVisitReads=true;
  await expect(readScopedNavigationCount('/visits',scope('org_admin','org'))).resolves.toBe(7);
  expect(getScheduledVisitExactCount).toHaveBeenCalledWith(actor('org_admin','org'),undefined);
  getScheduledVisitExactCount.mockResolvedValue(null);
  await expect(readScopedNavigationCount('/visits',scope('org_admin','org'))).rejects.toThrow('Visit count unavailable');
  expect(getNavigationCountRoutes(JSON.stringify(['live','actor','provider','driver','org']),['/visits'])).toEqual([]);
});

test('published health news count is available only to admitted management roles',async()=>{
 getCurrentUser.mockResolvedValue(actor('org_admin','org'));
 getHealthNewsExactCount.mockResolvedValue(0);
 await expect(readScopedNavigationCount('/health-news',scope('org_admin','org'))).resolves.toBe(0);
 expect(getHealthNewsExactCount).toHaveBeenCalledWith({},true,undefined);
 await expect(readScopedNavigationCount('/health-news',scope('provider'))).rejects.toThrow('scope unavailable');
});


test('financial navigation counts are exact and role-scoped without combining domains',async()=>{
 const paths=['/wallet','/insurance','/subscriptions'];
 expect(getNavigationCountRoutes(scope(),paths)).toEqual(paths);
 expect(getNavigationCountRoutes(scope('org_admin','org'),paths)).toEqual(['/wallet']);
 expect(getNavigationCountRoutes(scope('provider'),paths)).toEqual([]);
 getCurrentUser.mockResolvedValue(actor('org_admin','org'));
 getWalletNavigationCount.mockResolvedValue(0);
 await expect(readScopedNavigationCount('/wallet',scope('org_admin','org'))).resolves.toBe(0);
 expect(getWalletNavigationCount).toHaveBeenCalledWith(actor('org_admin','org'),undefined);
 await expect(readScopedNavigationCount('/insurance',scope('org_admin','org'))).rejects.toThrow('scope unavailable');
 expect(getInsuranceNavigationCount).not.toHaveBeenCalled();
 getCurrentUser.mockResolvedValue(actor());
 getInsuranceNavigationCount.mockResolvedValue(null);
 await expect(readScopedNavigationCount('/insurance',scope())).rejects.toThrow('Exact count unavailable');
});
