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
