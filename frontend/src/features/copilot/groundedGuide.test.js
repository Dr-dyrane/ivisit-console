import {getGuideTopics,findGuideTopics,getGuideCommand,getGuideAccessAdvice} from './groundedGuide';
import {executeCopilotCommand} from './services/consoleCopilotExecutionService';

test('guidance is scoped to the current role, route and actual hospital-create capability',()=>{
  const principal={id:'actor',role:'org_admin',organization_id:'org',organization_scope:{state:'ready',organizationId:'org',facilityIds:['hospital']}};
  expect(getGuideTopics(principal,()=>true,false).map(x=>x.id)).not.toContain('add-hospital');
  const allowed=getGuideTopics(principal,(_,path)=>path.startsWith('/hospitals'),true);
  expect(allowed.map(x=>x.id)).toEqual(['add-hospital','beds','pricing','fleet']);
  expect(getGuideTopics({id:'actor',role:'viewer'},()=>true,true).map(x=>x.id)).toEqual(['settings']);
  expect(getGuideTopics(null,()=>true,true)).toEqual([]);
  expect(getGuideCommand('map',allowed)).toBeNull();
});
test('only verified matches and fixed registered routes are offered',async()=>{
  const allowed=getGuideTopics({id:'actor',role:'org_admin'},()=>true,true);
  expect(findGuideTopics('How do I add a hospital?',allowed).map(x=>x.id)).toEqual(['add-hospital']);
  expect(findGuideTopics('review requests and live map',allowed).map(x=>x.id)).toEqual(['requests','map']);
  expect(findGuideTopics('delete every patient',allowed)).toEqual([]);
  const navigate=jest.fn();
  const command=getGuideCommand('add-hospital',allowed);
  await executeCopilotCommand(command.command,{actionId:command.actionId,navigate,storage:null});
  expect(navigate).toHaveBeenCalledWith('/hospitals');
});
test('legacy capability gaps do not change actual route admission, while subtype and scope stay bounded',()=>{
  const principal={id:'operator',role:'org_admin',organization_id:'org'};
  expect(getGuideTopics(principal,()=>true,false).map(x=>x.id)).not.toEqual(expect.arrayContaining(['beds','pricing','fleet']));
  expect(getGuideTopics({...principal,is_active:false},()=>true,true)).toEqual([]);
  const dispatcher=getGuideTopics({id:'dispatcher',role:'dispatcher'},()=>true,true);
  expect(dispatcher.map(x=>x.id)).toEqual(['settings','requests','map']);
  expect(getGuideCommand('support',dispatcher)).toBeNull();
  expect(findGuideTopics('approve someone else’s insurance claim',dispatcher)).toEqual([]);
});

test('recognized unavailable intents explain authority without command or bypass',()=>{
 const ask=(q,p,cap=false)=>getGuideAccessAdvice(q,p,getGuideTopics(p,()=>true,cap));
 for(const role of ['admin','dispatcher','provider']){
   const profile={id:role,role};
   expect(ask('I want to add a hospital',profile)).toEqual([{id:'add-hospital',title:'Add a hospital',detail:expect.stringContaining('Your current role cannot submit')}]);
   expect(getGuideCommand('add-hospital',getGuideTopics(profile,()=>true,true))).toBeNull();
 }
 const org={id:'org-admin',role:'org_admin',organization_id:'org',onboarding_status:'complete',is_active:true};
 expect(ask('register a hospital',org)[0].detail).toContain('organization scope is unavailable');
 expect(ask('manage bed capacity',org)[0].detail).toContain('facility scope is unavailable');
 const verifiedOrg={...org,organization_scope:{state:'ready',organizationId:'org',verificationStatus:'verified'}};
 expect(ask('add a hospital',verifiedOrg)[0].detail).toBe('Hospital registration is not currently available in this workspace.');
 expect(ask('add a hospital',verifiedOrg,true)).toEqual([]);
 expect(ask('add a hospital',{...verifiedOrg,is_active:false},true)[0].detail).toContain('active, authorized account');
 expect(ask('create support request',{id:'d',role:'dispatcher'})[0].detail).toContain('cannot submit one');
 expect(ask('review payments',{id:'d',role:'dispatcher'})[0].detail).toContain('organization administrators');
 expect(ask('delete every patient',{id:'d',role:'dispatcher'})).toEqual([]);
 const routeDenied={id:'admin',role:'admin'};
 expect(getGuideAccessAdvice('create a support request',routeDenied,getGuideTopics(routeDenied,()=>false,false))[0].detail).toContain('not currently available within your authorized workspace');
});

test('session history preserves verified phrases and removes freeform sensitive input',()=>{
  const {safeArchiveQuestion}=require('./groundedGuide');
  expect(safeArchiveQuestion('How do I add a hospital?')).toBe('How do I add a hospital?');
  expect(safeArchiveQuestion('add hospital patient 123 Jane Doe')).toBe('Add a hospital');
  expect(safeArchiveQuestion('a private message with an identifier 123')).toBe('Unrecognized question');
});

test('dispatch guidance privileges the canonical writer and refuses unsupported roles or scope',()=>{
 const dispatcher={id:'dispatcher',role:'dispatcher',organization_id:'org'};
 const topics=getGuideTopics(dispatcher,()=>true,false);
 expect(findGuideTopics('How do I dispatch an ambulance?',topics).map(x=>x.id)).toEqual(['dispatch']);
 expect(getGuideCommand('dispatch',topics)).toMatchObject({actionId:'review.requests'});
 expect(topics.find(x=>x.id==='dispatch').steps[2].body).toContain('An offer is not an accepted ride');
 const provider={id:'provider',role:'provider',organization_id:'org'};
 expect(getGuideCommand('dispatch',getGuideTopics(provider,()=>true,false))).toBeNull();
 expect(getGuideAccessAdvice('dispatch an ambulance',provider,getGuideTopics(provider,()=>true,false))[0].detail).toContain('dispatchers');
 expect(getGuideAccessAdvice('dispatch an ambulance',{id:'dispatcher',role:'dispatcher'},[])[0].detail).toContain('scope is unavailable');
});

describe('safe creation handoffs from Ivi',()=>{
 const actor={id:'operator',role:'org_admin',organization_id:'own',organization_scope:{state:'ready',organizationId:'own'}};
 const examples=[
  ['How can I add a staff member?', 'invite-staff', '/users?add=true'],
  ['I need to onboard a driver', 'invite-driver', '/users?add=true&invite=driver'],
  ['I want to register an ambulance', 'register-unit', '/ambulances?add=true'],
 ];
 test.each(examples)('%s opens only its allowlisted form', async(question,id,path)=>{
  const topics=getGuideTopics(actor,()=>true,false);
  expect(findGuideTopics(question,topics).map(t=>t.id)).toEqual([id]);
  const guide=getGuideCommand(id,topics);
  const navigate=jest.fn();
  await executeCopilotCommand(guide.command,{...guide,navigate,storage:null});
  expect(navigate).toHaveBeenCalledTimes(1);
  expect(navigate).toHaveBeenCalledWith(path);
 });
 test.each(examples)('%s cannot open the form across a missing role, scope or route', (question,id)=>{
  const denied=[
   [{...actor,role:'dispatcher'},()=>true],
   [{...actor,is_active:false},()=>true],
   [{...actor,organization_scope:{state:'ready',organizationId:'foreign'}},()=>true],
   [actor,()=>false],
  ];
  for(const [profile,canReach] of denied) {
   const topics=getGuideTopics(profile,canReach,false);
   expect(getGuideCommand(id,topics)).toBeNull();
   expect(getGuideAccessAdvice(question,profile,topics).map(t=>t.id)).toContain(id);
  }
 });
});

test('friendly conversational openings stay local, bounded and inert',()=>{
 const {getIviSocialReply,safeArchiveQuestion}=require('./groundedGuide');
 for(const input of ['hi ivi','Hi, Ivi!','hey','good morning ivi','hello','how are you ivi','thanks ivi','who are you?']){
   expect(getIviSocialReply(input)).toMatchObject({kind:'social',topicIds:[]});
   expect(safeArchiveQuestion(input)).toBe(input);
 }
 for(const input of ['hi ivi add a hospital','hey send an ambulance','hello delete every patient','hi ivi patient John Smith']){
   expect(getIviSocialReply(input)).toBeNull();
 }
});

test('first-inventory setup points scoped staff to the real Beds workflow without inventing authority',()=>{
 const profile={id:'actor',role:'org_admin',organization_id:'org',organization_scope:{state:'ready',organizationId:'org',facilityIds:['hospital']}};
 const tops=getGuideTopics(profile,()=>true,true);
 for(const q of ['How do I set up the first beds?','Help me initialize bed inventory','I need first bed setup']){
  const [guide]=findGuideTopics(q,tops);expect(guide?.id).toBe('beds');
  expect(JSON.stringify(guide)).toContain('Set up capacity first');
  expect(JSON.stringify(guide)).toContain('Confirm capacity');
 }
 expect(getGuideCommand('beds',tops)).not.toBeNull();
 expect(findGuideTopics('set up initial beds',getGuideTopics({...profile,role:'viewer'},()=>true,true))).toEqual([]);
 expect(getGuideCommand('beds',getGuideTopics({...profile,organization_scope:null},()=>true,true))).toBeNull();
});
