import {getHospitalOperatorScope,getHospitalCopilotIntent} from './hospitalIntent';
const profile={role:'org_admin',organization_id:'o',organization_scope:{state:'ready',organizationId:'o',facilityIds:['a']}};
test('single validated facility opens directly; multiple facilities require user selection',()=>{
 expect(getHospitalCopilotIntent(profile,'?copilot=beds')).toMatchObject({hospitalId:'a',section:'beds'});
 expect(getHospitalCopilotIntent({...profile,organization_scope:{...profile.organization_scope,facilityIds:['a','b']}},'?copilot=pricing')).toMatchObject({hospitalId:null,section:'pricing'});
});
test('rejects invalid roles, scope and arbitrary section',()=>{
 expect(getHospitalCopilotIntent({...profile,role:'provider'},'?copilot=fleet')).toBeNull();
 expect(getHospitalCopilotIntent(profile,'?copilot=delete')).toBeNull();
 expect(getHospitalOperatorScope({...profile,organization_id:'elsewhere'})).toBeNull();
});
