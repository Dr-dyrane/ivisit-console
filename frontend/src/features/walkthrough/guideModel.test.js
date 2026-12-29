import {guideScope,guideSteps,readGuide,writeGuide,blankGuide} from './guideModel';
import {getAccessibleNav} from '../../config/navigation';
const auth={user:{id:'x'},profile:{id:'x',role:'admin'},assuranceState:{status:'satisfied'}};
test('all role steps remain within authorized route destinations',()=>{
 for(const [role,provider_type] of [['admin'],['org_admin'],['dispatcher'],['provider'],['provider','driver'],['sponsor'],['viewer']]){
  const profile={role,provider_type,organization_id:'org'};
  const nav=getAccessibleNav(profile);
  const paths=[...nav.main,...['ops','mgmt','finance','user'].flatMap(key=>nav[key]?.items||[])].map(i=>i.path);
  expect(guideSteps(profile).every(s=>paths.includes(s.path))).toBe(true);
 }
 expect(guideSteps({role:'org_admin'}).map(s=>s.path)).toEqual(['/','/settings']);
 expect(guideSteps({role:'org_admin',organization_id:'x'}).map(s=>s.path)).not.toContain('/verification');
 expect(guideSteps({role:'provider',provider_type:'driver'}).map(s=>s.path)).not.toContain('/visits');
});
test('scoped persistence, quiet preference and isolation',()=>{
 const scope=guideScope(auth,false);
 writeGuide(scope,{at:2,status:'paused',quiet:true});
 expect(readGuide(scope)).toEqual({at:2,status:'paused',quiet:true});
 expect(readGuide(guideScope(auth,true))).toEqual(blankGuide());
 const hostedDemo=guideScope({...auth,isIsolatedDemo:true},false);
 expect(hostedDemo).toBe(guideScope(auth,true));
 writeGuide(hostedDemo,{at:1,status:'paused',quiet:false});
 expect(readGuide(scope)).toEqual({at:2,status:'paused',quiet:true});
 expect(readGuide(hostedDemo)).toEqual({at:1,status:'paused',quiet:false});
 expect(readGuide(guideScope({...auth,profile:{...auth.profile,role:'viewer'}},false))).toEqual(blankGuide());
 expect(guideScope({...auth,user:{id:'changed'}},false)).toBeNull();
 localStorage.clear();
 sessionStorage.clear();
});

test('inactive identities and unproved organization scope do not offer operational guide steps',()=>{
 expect(guideScope({...auth,profile:{...auth.profile,is_active:false}},false)).toBeNull();
 expect(guideSteps({role:'org_admin',organization_id:'org',organization_scope:{state:'missing_org',organizationId:'org'}}).map(s=>s.path)).toEqual(['/','/settings']);
 expect(guideSteps({role:'org_admin',organization_id:'org',organization_scope:{state:'ready',organizationId:'another'}}).map(s=>s.path)).toEqual(['/','/settings']);
});

test('the first-ambulance guide teaches staff before the vehicle and requires scoped routes',()=>{
 const profile={role:'org_admin',organization_id:'org',organization_scope:{state:'ready',organizationId:'org',primaryFacilityId:'base',facilityIds:['base']}};
 const steps=guideSteps(profile);
 const pending=guideSteps(profile,true);
 expect(pending.map(s=>s.path)).toEqual(steps.map(s=>s.path));
 expect(pending.at(-2).detail).toMatch(/Add user.*pending person.*Invite user.*Provider → Driver.*Neither action makes a driver eligible/);
 expect(guideSteps({...profile,role:'dispatcher'},true).map(s=>s.id)).not.toContain('setup-invite-driver');
 expect(steps.slice(-2).map(s=>s.path)).toEqual(['/users','/ambulances']);
 expect(steps.at(-2).detail).toMatch(/Invite user.*Provider → Driver.*duplicate invite/);
 expect(steps.at(-1).detail).toMatch(/base station.*eligible, unassigned driver.*crew on duty.*readiness is checked separately/);
 expect(guideSteps({...profile,role:'dispatcher'}).map(s=>s.id)).not.toContain('setup-invite-driver');
 const noBase=guideSteps({...profile,organization_scope:{...profile.organization_scope,primaryFacilityId:null,facilityIds:[]}});
 expect(noBase.map(s=>s.id)).not.toContain('setup-register-unit');
 expect(noBase.at(-1)).toMatchObject({id:'setup-fleet-base',path:'/hospitals'});
 const {firstAmbulancePathway}=require('./guideModel');
 expect(firstAmbulancePathway(profile,path=>path==='/users')).toEqual([]);
});
