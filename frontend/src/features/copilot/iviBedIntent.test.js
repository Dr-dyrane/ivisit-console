import {isBedCapacityQuestion} from './iviBedIntent';
import {findGuideTopics,getGuideTopics,getGuideAccessAdvice} from './groundedGuide';
const org={id:'actor',role:'org_admin',organization_id:'org',organization_scope:{state:'ready',organizationId:'org',facilityIds:['h']}};
test.each(['configure bed capacity','please update ICU beds','Could you set the bed availability at Northside Hospital to 4?','Ivi: adjust total bed capacity','set private beds to 3'])('explicit bounded draft intent %s',q=>expect(isBedCapacityQuestion(q)).toBe(true));
test.each(['how do I configure bed capacity','what is bed capacity','configure bed capacity and dispatch an ambulance','do not update beds','retire bed inventory','set bed pricing'])('not a direct mutation draft %s',q=>expect(isBedCapacityQuestion(q)).toBe(false));
test('role denial and organization guide are distinct',()=>{
 expect(findGuideTopics('configure bed capacity',getGuideTopics(org,()=>true)).map(t=>t.id)).toEqual(['beds']);
 const dispatcher={...org,role:'dispatcher'};
 const topics=getGuideTopics(dispatcher,()=>true);
 expect(findGuideTopics('configure bed capacity',topics)).toEqual([]);
 expect(getGuideAccessAdvice('configure bed capacity',dispatcher,topics)[0].id).toBe('beds');
});
