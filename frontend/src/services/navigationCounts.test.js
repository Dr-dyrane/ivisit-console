import { getNavigationCountRoutes, readScopedNavigationCount } from './navigationCounts';
import { getCurrentUser } from './authService';
import { getHospitalExactCount } from './hospitals/pageQueries';
import { getEmergencyPageExactCount } from './emergency/listQueries';
import { getPricingFamilyExactCount,loadOrganizationHospitals } from './pricing/projectionQueries';
jest.mock('./authService',()=>({getCurrentUser:jest.fn()}));
jest.mock('./hospitals/pageQueries',()=>({getHospitalExactCount:jest.fn()}));
jest.mock('./emergency/listQueries',()=>({getEmergencyPageExactCount:jest.fn()}));
jest.mock('./ambulances/pageQueries',()=>({getAmbulanceExactCount:jest.fn()}));
jest.mock('./doctorsService',()=>({getDoctorExactCount:jest.fn()}));
jest.mock('./profiles/usersPageRead',()=>({getUserExactCount:jest.fn()}));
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
