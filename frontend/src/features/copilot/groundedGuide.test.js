import {getGuideTopics,findGuideTopics,getGuideCommand} from './groundedGuide';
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
