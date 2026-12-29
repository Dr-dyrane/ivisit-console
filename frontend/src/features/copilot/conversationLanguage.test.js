import {getGuideContextTopic,getGuideAccessAdvice,getGuideTopics,safeArchiveQuestion} from './groundedGuide';
import {dispatchQuestion} from './services/iviAgent';
import {needsSelectionHelp} from './conversationLanguage';
import {resolveReviewIntent} from './requestConversation';

test.each([
  ['Can you show my preferences please?', 'settings'],
  ['How can we enrol a new clinic?', 'add-hospital'],
  ['How do we roster a clinician?', 'schedules'],
  ['Where do I see my appiontments?', 'visits'],
  ['Could I report a bug here?', 'support'],
  ['I need to check a payment', 'payments'],
  ['Where can we view our incoming queue?', 'requests'],
  ['How can I allocate a responder?', 'dispatch'],
  ['I want to follow the unit', 'map'],
  ['How do I change bed count?', 'beds'],
  ['Where can we see ambulance fees?', 'pricing'],
  ['Can I enrol another vehicle?', 'fleet'],
  ['How do we verify a hospital?', 'approvals'],
])('guide paraphrase %s',(q,id)=>expect(getGuideContextTopic(q)).toBe(id));

test('a repaired guide cannot grant access or archive free text',()=>{
 const viewer={id:'test',role:'viewer'};
 const q='Could you help me check paymnts for Jamie?';
 expect(getGuideAccessAdvice(q,viewer,getGuideTopics(viewer,()=>true,false))[0].id).toBe('payments');
 expect(safeArchiveQuestion(q)).toBe('Review payments');
 expect(getGuideContextTopic('View bed inventory')).toBeNull();
});
test.each(['Please inspect ride 3','Actually, check the third ride','What about number three?','Show the 3rd request please'])('read-only ordinal %s',q=>{
 expect(dispatchQuestion(q,true)).toEqual({action:'checkRide',index:2});
 expect(dispatchQuestion(q)).toBeNull();
});
test.each(['Open the first or second one','Check the fifth one','What about the other one?'])('clarify ambiguous references %s',q=>{
 expect(dispatchQuestion(q,true)).toBeNull();
 expect(needsSelectionHelp(q)).toBe(true);
 expect(resolveReviewIntent(q,{groups:{requests:2}})).toBeNull();
});
test('no guessing navigation, permissions or writes',()=>{
 for(const q of ['Opne the second one','Do not open the first one','Assign the second one','Send a unit now','Check the second one and send it']){
   expect(dispatchQuestion(q,true)).toBeNull();
 }
 expect(needsSelectionHelp('How do I add a shift?')).toBe(false);
});

test.each([
 ['Where can I look up staffing hours?','schedules'],
 ['How far away is our driver?','map'],
 ['How can I file a complaint?','support'],
 ['How do I change my email?','settings'],
 ['How do I put a van into service?','fleet'],
])('additional guide paraphrase %s',(q,id)=>expect(getGuideContextTopic(q)).toBe(id));

test.each([
 ['Actually, inspect ride 1',0],['Please check number one',0],['Is the first one ready?',0],
 ['No, show number 3 instead',2],['Can we try the third one?',2],
])('additional read-only dispatch paraphrase %s',(q,index)=>{
 expect(dispatchQuestion(q,true)).toEqual({action:'checkRide',index});
 expect(dispatchQuestion(q)).toBeNull();
});

test.each(['Which was received earliest?','What is the earliest request here?','Which has the earliest timestamp?'])('earliest request %s',q=>{
 expect(resolveReviewIntent(q,{groups:{requests:4},activeGroup:'requests'})?.action).toBe('oldest');
});

test.each(['What else was on this list?','Show everyone else','Anything besides that one?'])('remaining queue %s',q=>{
 expect(resolveReviewIntent(q,{groups:{requests:4},activeGroup:'requests'})?.action).toBe('rest');
});

test.each(['Do not open number one','Open the first or the last','Offer the second ride now','Check number one and send it'])('unresolved risky phrasing %s',q=>{
 expect(dispatchQuestion(q,true)).toBeNull();
});

test.each([['How do i ad a hospitl?','add-hospital'],['Who needs sign-off?','approvals']])('recognizes bounded guide phrasing %s',(q,id)=>expect(getGuideContextTopic(q)).toBe(id));
test.each(['Add beds','View bed inventory'])('specific bed guidance explains unavailable authority: %s',q=>{
 const viewer={id:'viewer',role:'viewer'};
 expect(getGuideAccessAdvice(q,viewer,getGuideTopics(viewer,()=>true,false))[0]?.id).toBe('beds');
});
