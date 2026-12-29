import { completedRideFollowup } from './requestConversation';
import {resolveReviewIntent,isDirectReviewQuestion,buildReviewAnswer,sameReviewMembers,requestAgeText,isCompletedRideQuestion,buildCompletedRideAnswer} from './requestConversation';

const rows=[
  {id:'a',displayId:'R-104',status:'pending_approval',serviceType:'ambulance',createdAt:'2026-12-27T20:00:00Z',unitAssigned:false},
  {id:'b',displayId:'R-105',status:'pending_approval',createdAt:'2026-12-27T20:10:00Z'},
  {id:'c',displayId:'R-106',status:'pending_approval',createdAt:'2026-12-27T20:15:00Z'},
];
const evidence={availability:'available',count:3,complete:true,rows,observedAt:'2026-12-27T20:18:00Z'};
const referent={groups:{requests:3,approvals:4}};
test('resolves prior groups, paraphrases, ambiguity and ordinal references',()=>{
  expect(resolveReviewIntent('Which of those three has been waiting longest?',referent)).toMatchObject({action:'wait',group:'requests'});
  expect(resolveReviewIntent('Which one came in first?',{...referent,activeGroup:'requests'})).toMatchObject({action:'oldest',group:'requests'});
  expect(resolveReviewIntent('Which of those three has been waiting longest?',{groups:{requests:3,approvals:3}})).toMatchObject({action:'clarify',choices:['requests','approvals']});
  expect(resolveReviewIntent('Open the second one',{...referent,activeGroup:'requests'})).toMatchObject({action:'open',group:'requests',index:1});
  expect(resolveReviewIntent('How do I add a hospital?',referent)).toBeNull();
});
test('does not invent wait semantics, causal explanation or urgency',()=>{
  const result=buildReviewAnswer({action:'wait',group:'requests'},referent,evidence);
  expect(result.title).toBe('Review start times are unavailable.');
  expect(result.body).toContain('R-104 was created first');
  expect(result.body).toContain('Creation time alone');
  expect(result.selectedId).toBe('a');
  expect(requestAgeText(rows[0],evidence.observedAt)).toBe('Created 18 min ago');
  const why=buildReviewAnswer({action:'why',group:'requests'},{...referent,evidence,selectedId:'a'},evidence);
  expect(why.body).toContain('No unit is assigned.');
  expect(why.body).toContain('does not explain why');
});
test('order refers to last visible list, not new query order',()=>{
  const prior={...referent,evidence,selectedId:'a',visibleIds:['b','c']};
  expect(buildReviewAnswer({action:'rest',group:'requests'},prior,evidence).rows).toEqual(rows.slice(1));
  expect(buildReviewAnswer({action:'open',group:'requests',index:1},prior,{...evidence,rows:[...rows].reverse()}).openId).toBe('c');
  expect(buildReviewAnswer({action:'open',group:'requests',index:1},prior,{...evidence,rows:[rows[0],rows[1],{...rows[2],id:'d'}]})).toMatchObject({changed:true});
});
test('partial, denied, empty and invalid timestamps are separate outcomes',()=>{
  expect(buildReviewAnswer({action:'wait',group:'requests'},referent,{...evidence,complete:false}).title).toBe('Partial coverage');
  expect(buildReviewAnswer({action:'wait',group:'requests'},referent,{availability:'denied'}).title).toBe('Access unavailable');
  expect(buildReviewAnswer({action:'wait',group:'requests'},referent,{...evidence,count:0,rows:[]}).title).toBe('Queue clear');
  expect(buildReviewAnswer({action:'wait',group:'requests'},referent,{...evidence,rows:rows.map(row=>({...row,createdAt:'2099-01-01T00:00:00Z'}))}).title).toBe('Time unavailable');
});
test('ties retain both records without a fabricated unique selection',()=>{
  const tied={...evidence,rows:[rows[0],{...rows[1],createdAt:rows[0].createdAt},rows[2]]};
  expect(buildReviewAnswer({action:'wait',group:'requests'},referent,tied)).toMatchObject({title:'Review start times are unavailable.',body:expect.stringContaining('share the earliest creation time'),selectedId:null,rows:tied.rows.slice(0,2)});
  expect(sameReviewMembers(evidence,tied)).toBe(true);
});
test('tie can be inspected by visible ordinal before a causal follow-up',()=>{
  const prior={...referent,evidence,visibleIds:['a','b']};
  expect(resolveReviewIntent('Tell me about the second one',{...prior,activeGroup:'requests'})).toMatchObject({action:'inspect',group:'requests',index:1});
  expect(buildReviewAnswer({action:'inspect',group:'requests',index:1},prior,evidence)).toMatchObject({selectedId:'b'});
  expect(buildReviewAnswer({action:'oldest',group:'approvals'},{groups:{requests:2}},evidence).title).toBe('Approvals unavailable');
});

test('only exact high-confidence review commands bypass language interpretation',()=>{
  expect(isDirectReviewQuestion('Show the rest')).toBe(true);
  expect(isDirectReviewQuestion('Which request came in first?')).toBe(true);
  expect(isDirectReviewQuestion('Why is that one still pending?')).toBe(true);
  expect(isDirectReviewQuestion('Which requests arrived before the others?')).toBe(false);
  expect(isDirectReviewQuestion('Why is that one still pending and should I delete it?')).toBe(false);
});

describe('natural completed ride queries',()=>{
 test.each(["whos ride just git completed?","Whose ride just got completed?","Which ambulance ride finished last?","latest completed ride"])('recognizes %s',q=>expect(isCompletedRideQuestion(q)).toBe(true));
 test.each(["How do I complete a ride?","What is the oldest request?","Add a hospital"])('does not misclassify %s',q=>expect(isCompletedRideQuestion(q)).toBe(false));
 it('does not invent an identity or recency',()=>{expect(buildCompletedRideAnswer({availability:'available',count:1,unrankable:true}).title).toBe('Completion time unavailable');expect(buildCompletedRideAnswer({availability:'denied'}).title).toBe('Access unavailable');});
 it('returns truthful latest scoped result and ties',()=>{const row={id:'a',patientName:'Synthetic Patient',completedAt:'2026-12-27T20:00:00Z'};expect(buildCompletedRideAnswer({availability:'available',count:1,rows:[row]})).toMatchObject({title:'Latest completed ride',rows:[row]});expect(buildCompletedRideAnswer({availability:'available',count:2,rows:[row,{...row,id:'b'}]}).title).toBe('Latest completed rides');});
});

describe('completed ride conversational references',()=>{
 const evidence={availability:'available',rows:[{id:'a'},{id:'b'}]};
 test('unique record can be opened by pronoun; ties require selection',()=>{
  expect(completedRideFollowup('open it',{...evidence,rows:[evidence.rows[0]]})).toEqual({action:'openCompleted',recordId:'a'});
  expect(completedRideFollowup('open it',evidence)).toEqual({action:'chooseCompleted'});
  expect(completedRideFollowup('open it',{...evidence,rows:[evidence.rows[0]],moreTies:true})).toEqual({action:'chooseCompleted'});
 });
 test('ordinal selects displayed record only',()=>{
  expect(completedRideFollowup('Please open the second one',evidence)).toEqual({action:'openCompleted',recordId:'b'});
  expect(completedRideFollowup('open the fourth ride',evidence)).toEqual({action:'chooseCompleted'});
  expect(completedRideFollowup('delete the second one',evidence)).toBeNull();
  expect(completedRideFollowup('open it',{availability:'denied'})).toEqual({action:'chooseCompleted'});
 });
});

describe('context must not swallow a different or conflicting request',()=>{
 const active={...referent,activeGroup:'requests'};
 test.each([
  "Don't open the second request",
  "Open the second one and cancel it",
  "Open the first hospital",
  "Show the rest of the hospitals",
  "Why is my hospital not verified?",
  "Which hospital is oldest?",
  "Which request came in first and then approve it",
  "Do not assign a unit",
  "How do I assign a unit?"
 ])('does not route %s into the current request queue',q=>expect(resolveReviewIntent(q,active)).toBeNull());
 test.each([
  'Please open the second request',
  'Tell me about the fourth ride',
  'Show the rest',
  'Why is that one still pending?',
  'Which request is oldest?',
  'Assign a unit'
 ])('retains clear contextual intent: %s',q=>expect(resolveReviewIntent(q,active)).not.toBeNull());
 test.each([
  "Don't show the latest completed ride",
  "Which ride completed last and cancel it",
  "How do I change the latest completed ride?",
  "Why was the last ride completed?"
 ])('does not fetch completed rides for %s',q=>expect(isCompletedRideQuestion(q)).toBe(false));
});
