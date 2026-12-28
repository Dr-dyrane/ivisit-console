import {getGuideTopics,findGuideTopics,getGuideCommand} from './groundedGuide';
import {executeCopilotCommand} from './services/consoleCopilotExecutionService';

test('guidance is scoped to the current role, route and actual hospital-create capability',()=>{
  const principal={id:'actor',role:'org_admin'};
  expect(getGuideTopics(principal,()=>true,false).map(x=>x.id)).not.toContain('add-hospital');
  const allowed=getGuideTopics(principal,(_,path)=>path.startsWith('/hospitals'),true);
  expect(allowed.map(x=>x.id)).toEqual(['add-hospital','beds']);
  expect(getGuideTopics({id:'actor',role:'viewer'},()=>true,true)).toEqual([]);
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
