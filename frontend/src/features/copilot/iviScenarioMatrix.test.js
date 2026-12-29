import {getGuideTopics,getGuideCommand,findGuideTopics,getGuideAccessAdvice,getGuideCapabilityReply,getGuideContextTopic,getGuideFollowup} from './groundedGuide';
import {buildReviewAnswer,resolveReviewIntent} from './requestConversation';
import {validateIviIntent,reviewIntentFromModel} from './services/iviIntentService';
const questions=[
 ['add-hospital','How do I add a hospital?',['org_admin']],
 ['beds','How do I manage bed capacity?',['org_admin']],
 ['pricing','How do I review service pricing?',['org_admin']],
 ['fleet','How do I manage ambulances?',['org_admin']],
 ['register-unit','I need to register an ambulance',['admin','org_admin']],
 ['schedules','How do I add shift?',['admin','org_admin']],
 ['approvals','How do I review verification?',['admin','org_admin']],
 ['visits','How do I find a visit or appointment?',['admin','org_admin','provider']],
 ['support','How do I create a support request?',['admin','org_admin','provider']],
 ['payments','How do I review payments?',['admin','org_admin']],
 ['settings','How do I find account settings?',['admin','org_admin','provider','dispatcher','sponsor','viewer']],
 ['requests','How do I review emergency requests?',['admin','org_admin','provider','dispatcher']],
 ['dispatch','How do I assign a responder?',['admin','org_admin','dispatcher']],
 ['map','How do I track a live ride?',['admin','org_admin','provider','dispatcher']],
];
const roles=['admin','org_admin','provider','dispatcher','sponsor','viewer'];
const principal=role=>({id:role,role,organization_id:'org',onboarding_status:'complete',is_active:true,organization_scope:{state:'ready',organizationId:'org',verificationStatus:'verified',facilityIds:['facility']}});
const cases=roles.flatMap(role=>questions.map(q=>[role,...q]));
test.each(cases)('%s × %s — scoped guide, denial and contextual options',(role,id,question,allowed)=>{
 const p=principal(role),topics=getGuideTopics(p,()=>true,role==='org_admin');
 const isAllowed=allowed.includes(role);
 expect(getGuideContextTopic(question)).toBe(id);
 expect(findGuideTopics(question,topics).some(topic=>topic.id===id)).toBe(isAllowed);
 expect(Boolean(getGuideCommand(id,topics))).toBe(isAllowed);
 const denied=getGuideAccessAdvice(question,p,topics);
 expect(denied.some(topic=>topic.id===id)).toBe(!isAllowed);
 const answer=getGuideCapabilityReply('What can I do instead?',id,p,topics);
 expect(answer).not.toBeNull();
 expect(answer.topicIds.every(candidate=>Boolean(getGuideCommand(candidate,topics)))).toBe(true);
 if(!isAllowed)expect(answer.topicIds).not.toContain(id);
 expect(getGuideFollowup('Why not?',id)).toBe('explain');
 expect(getGuideFollowup('What should I do next?',id)).toBe('next');
 expect(getGuideFollowup('Can you do it for me?',id)).toBe('draft');
});
test.each(roles)('%s — revoked route, inactive account and missing scopes are not bypassed',role=>{
 const p=principal(role);
 const denied=getGuideTopics(p,()=>false,true);
 expect(denied).toEqual([]);
 expect(getGuideTopics({...p,is_active:false},()=>true,true)).toEqual([]);
 const reply=getGuideCapabilityReply('What can I do?','fleet',p,denied);
 expect(reply.topicIds).toEqual([]);
 expect(reply.body).toContain('no verified workflows');
 if(role!=='admin')expect(getGuideTopics({...p,organization_id:null},()=>true,false).map(t=>t.id)).not.toContain('dispatch');
});
const seed={groups:{requests:2,approvals:2},activeGroup:'requests'};
const rows=[{id:'a',serviceType:'ambulance',unitAssigned:false,createdAt:'2026-12-28T08:00:00Z'},{id:'b',serviceType:'ambulance',unitAssigned:true,createdAt:'2026-12-28T08:10:00Z'}];
const evidence={availability:'available',complete:true,count:2,rows,observedAt:'2026-12-28T09:00:00Z'};
test.each([
 ['denied',{availability:'denied'},'Access unavailable'],
 ['offline',{availability:'unavailable'},'Review unavailable'],
 ['partial',{...evidence,complete:false},'Partial coverage'],
 ['empty',{...evidence,count:0,rows:[]},'Queue clear'],
 ['changed members',{...evidence,rows:[rows[0],{...rows[1],id:'c'}]},'The queue changed'],
])('dispatch %s — no stale assignment or navigation',(_,next,title)=>{
 const answer=buildReviewAnswer({action:'assign',group:'requests'},{...seed,evidence,selectedId:'b',visibleIds:['a','b']},next);
 expect(answer.title).toBe(title);
 expect(answer.openId).toBeUndefined();
});
test('explicit assign is handoff only, model-selected open is inspection only',()=>{
 expect(resolveReviewIntent('Assign a unit',seed)).toMatchObject({action:'assign'});
 const answer=buildReviewAnswer({action:'assign',group:'requests'},{...seed,evidence,selectedId:'a'},evidence);
 expect(answer.body).toContain('no assignment has been made');
 expect(answer.openId).toBeUndefined();
 const inferred=validateIviIntent({kind:'review',topic:'none',action:'open',group:'requests',ordinal:1});
 expect(reviewIntentFromModel(inferred,seed).action).toBe('inspect');
 expect(validateIviIntent({...inferred,action:'dispatch-now'})).toBeNull();
});
