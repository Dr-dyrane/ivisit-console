import {buildWorkspaceSetup} from './workspaceSetupModel';
const profile={first_name:'Demo',last_name:'Operator',phone:'123'};
const guideState={status:'new',quiet:false};
test('record-derived setup is separate from a visit to the guide',()=>{
 const result=buildWorkspaceSetup({profile,canOpenSettings:true,guideState,facilityExpected:true,hospitalItems:[{id:'beds',state:'complete'},{id:'verify',state:'pending'},{id:'fleet',state:'optional'}]});
 expect(result.groups.map(g=>g.id)).toEqual(['account','facility','guide']);
 expect(result).toMatchObject({completed:3,total:5,done:false});
});
test('missing records remain unfinished; optional security and quiet guide do not pretend to be completed',()=>{
 const result=buildWorkspaceSetup({profile:{},canOpenSettings:true,guideState:{...guideState,quiet:true},facilityExpected:true,facilityUnavailable:true});
 expect(result).toMatchObject({completed:0,total:3,done:false});
 expect(result.groups[1].items[0].state).toBe('unknown');
});
test('other roles only get authorized account and guide, with optional work excluded',()=>{
 expect(buildWorkspaceSetup({profile,canOpenSettings:true,guideState:{status:'done'}})).toMatchObject({completed:3,total:3,done:true});
 expect(buildWorkspaceSetup({profile,canOpenSettings:false,guideState:{status:'done'}})).toMatchObject({completed:1,total:1,done:true});
});
