import {buildWorkspaceSetup,getGuidedSetupField,isGuidedSetupValueValid} from './workspaceSetupModel';
const profile={first_name:'Demo',last_name:'Operator',phone:'123'};
const guideState={status:'new',quiet:false};
test('record-derived setup is separate from a visit to the guide',()=>{
 const result=buildWorkspaceSetup({profile,canOpenSettings:true,guideState,facilityExpected:true,hospitalItems:[{id:'beds',state:'complete'},{id:'verify',state:'pending'},{id:'fleet',state:'optional'}]});
 expect(result.groups.map(g=>g.id)).toEqual(['account','facility','guide']);
 expect(result).toMatchObject({completed:3,total:4,done:false});
});
test('missing records remain unfinished; optional security and quiet guide do not pretend to be completed',()=>{
 const result=buildWorkspaceSetup({profile:{},canOpenSettings:true,guideState:{...guideState,quiet:true},facilityExpected:true,facilityUnavailable:true});
 expect(result).toMatchObject({completed:0,total:3,done:false});
 expect(result.groups[1].items[0].state).toBe('unknown');
});
test('other roles only get authorized account and guide, with optional work excluded',()=>{
 expect(buildWorkspaceSetup({profile,canOpenSettings:true,guideState:{status:'done'}})).toMatchObject({completed:2,total:2,done:true});
 expect(buildWorkspaceSetup({profile,canOpenSettings:false,guideState:{status:'done'}})).toMatchObject({completed:0,total:0,done:true});
});

test('guidance asks only the next missing identity input, and a half name is unfinished',()=>{
 const incomplete={first_name:'Demo',full_name:'Demo'};
 const model=buildWorkspaceSetup({profile:incomplete,canOpenSettings:true});
 expect(model.groups[0].items[0].state).toBe('todo');
 expect(getGuidedSetupField(model.groups[0].items[0],incomplete,null)).toMatchObject({entity:'account',key:'last_name',value:''});
 expect(getGuidedSetupField({id:'profile',state:'todo'},{},{name:'Hospital',phone:''})).toMatchObject({entity:'facility',key:'phone'});
 expect(getGuidedSetupField({id:'profile',state:'todo'},{},{name:'Hospital',retired_at:'2026-12-26'})).toBeNull();
 expect(getGuidedSetupField({id:'beds',state:'todo'},{},{})).toBeNull();
 expect(isGuidedSetupValueValid({key:'phone'},'+1 (555) 010-0123')).toBe(true);
 expect(isGuidedSetupValueValid({key:'phone'},'abc')).toBe(false);
});

test('pending, blocked and unsupported steps have no continuation; saved profile remains reviewable',()=>{
 const {resolveSetupAction}=require('./workspaceSetupModel');
 for(const state of ['pending','blocked','unknown','complete']){
  expect(resolveSetupAction({id:'verify',state},{destination:'/onboarding'})).toBeNull();
 }
 expect(resolveSetupAction({id:'verify',state:'todo'},{destination:'/onboarding'})).toBe('continue');
 expect(resolveSetupAction({id:'verify',state:'todo'},{})).toBeNull();
 expect(resolveSetupAction({id:'facility-check',state:'unknown'},{canRetry:true})).toBe('retry');
 expect(resolveSetupAction({id:'account-profile',state:'complete'},{destination:'/settings?setup=profile'})).toBe('review');
 expect(resolveSetupAction({id:'guide',state:'complete'})).toBe('guide');
 const registration=buildWorkspaceSetup({profile,canOpenSettings:true,organizationReview:{id:'verify',state:'pending'},guideState});
 expect(registration.groups.map(group=>group.id)).toEqual(['account','registration','guide']);
 expect(registration).toMatchObject({completed:2,total:3,done:false});
});

test('the first-ambulance pathway is navigable guidance and never increases completion',()=>{
 const {resolveSetupAction}=require('./workspaceSetupModel');
 const model=buildWorkspaceSetup({profile:{},ambulancePathway:[
  {id:'setup-invite-driver',title:'Invite your staff',path:'/users'},
  {id:'setup-register-unit',title:'Register your first ambulance',path:'/ambulances'},
 ]});
 expect(model.total).toBe(0);
 const [invite,unit]=model.groups[0].items;
 expect([invite.state,unit.state]).toEqual(['optional','optional']);
 expect(resolveSetupAction(invite,{destination:'/users'})).toBe('review');
 expect(resolveSetupAction(unit)).toBeNull();
});
