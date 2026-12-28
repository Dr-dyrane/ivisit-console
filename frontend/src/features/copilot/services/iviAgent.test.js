import {bindIviTools,IVI_WORKFLOWS,READ_TOOLS} from '../registry/iviToolRegistry';
import {getGuideTopics} from '../groundedGuide';
import {dispatchQuestion,runIviTurn} from './iviAgent';
import {resolveReviewIntent} from '../requestConversation';
import {reviewIntentFromModel,validateIviIntent} from './iviIntentService';

const profile={id:'sample',role:'admin',is_active:true};
const topics=getGuideTopics(profile,()=>true,false);
const tools=bindIviTools(topics,{dispatch:true,support:true,schedules:true});
const queue={availability:'available',count:2,rows:[{id:'a',label:'Ride A'},{id:'b',label:'Ride B'}]};
const selected={dispatchMode:true,refs:['a','b']};
const review={availability:'available',count:1,complete:true,rows:[{id:'a',serviceType:'ambulance',status:'pending_approval',displayId:'A'}]};
const seed={groups:{requests:1},activeGroup:'requests',selectedId:'a',evidence:review,visibleIds:['a']};
const sample=()=>({
  intent:dispatchQuestion('Check the second one',true),seed:selected,tools,
  readers:{
    dispatchQueue:jest.fn(async()=>queue),
    review:jest.fn(async()=>review),
    readiness:jest.fn(async(_,id)=>({requestId:id,ambulanceId:'unit',ambulanceLabel:'Ambulance One',checkedAt:'2026-12-28T10:00:00Z'})),
  },
  trace:jest.fn(),isCurrent:()=>true,signal:new AbortController().signal,
});
test('registry joins unique source journeys to restricted commands, reads and draft owners',()=>{
  expect(new Set(IVI_WORKFLOWS.map(w=>w.id)).size).toBe(71);
  expect(IVI_WORKFLOWS.flatMap(w=>w.reads).every(k=>READ_TOOLS[k])).toBe(true);
  expect(tools.workflow('05B').draft.owner).toBe('IviDispatchPanel');
  expect(tools.workflow('05D')).toEqual({draft:null,topic:null});
  expect(tools.workflow('07A').draft).toBeNull();
  expect(tools.workflow('16A').draft).toBeNull();
  expect(tools.draft('schedules').owner).toBe('IviSchedulePanel');
  expect(tools.canRead('constructor')).toBe(false);
  expect(bindIviTools([],{dispatch:true}).draft('dispatch')).toBeUndefined();
});
test('fresh queue then selected readiness only; no provider-controlled IDs or writes',async()=>{
  const input=sample();
  const result=await runIviTurn(input);
  expect(result.answer.body).toContain('No offer was sent');
  expect(result.selectedId).toBe('b');
  expect(input.readers.readiness).toHaveBeenCalledWith(expect.anything(),'b');
  expect(input.trace.mock.calls.map(([e])=>e.tool)).toEqual(['dispatchQueue','readiness']);
  expect(JSON.stringify(input.trace.mock.calls)).not.toContain('Ride B');
  expect(dispatchQuestion('dispatch an ambulance')).toBeNull();
  expect(dispatchQuestion('show dispatch queue')).toEqual({action:'queue'});
});
test('role, release and route denials cannot start a dispatch read',async()=>{
  for(const allowed of [[],getGuideTopics({...profile,role:'provider'},()=>true,false),getGuideTopics(profile,()=>false,false)]){
    const input=sample();
    const result=await runIviTurn({...input,tools:bindIviTools(allowed,{dispatch:true})});
    expect(result.answer.title).toBe('Access unavailable');
    expect(input.readers.dispatchQueue).not.toHaveBeenCalled();
  }
  expect(bindIviTools(topics).canRead('readiness')).toBe(false);
});
test('reordered or malformed results never check another ride',async()=>{
  const input=sample();
  input.readers.dispatchQueue.mockResolvedValueOnce({...queue,rows:[...queue.rows].reverse()}).mockResolvedValueOnce({...queue,count:4});
  expect((await runIviTurn(input)).answer.title).toBe('The queue changed');
  expect((await runIviTurn(input)).answer.title).toBe('Unable to verify');
  expect(input.readers.readiness).not.toHaveBeenCalled();
});
test('readiness mismatch and late permission loss fail closed',async()=>{
  const input=sample();
  input.readers.readiness.mockResolvedValueOnce({requestId:'a',ambulanceId:'unknown'});
  expect((await runIviTurn(input)).answer.title).toBe('Readiness not confirmed');
  let current=true;
  input.readers.dispatchQueue.mockImplementationOnce(async()=>{current=false;return queue;});
  await expect(runIviTurn({...input,isCurrent:()=>current})).rejects.toMatchObject({name:'AbortError'});
  expect(input.readers.readiness).toHaveBeenCalledTimes(1);
});
test('stop and timeout settle even when a service ignores cancellation',async()=>{
  const input=sample(), controller=new AbortController();
  input.readers.dispatchQueue.mockImplementation(()=>new Promise(()=>{}));
  const pending=runIviTurn({...input,signal:controller.signal});
  controller.abort();
  await expect(pending).rejects.toMatchObject({name:'AbortError'});
  expect((await runIviTurn({...input,timeoutMs:5})).answer.title).toBe('Unable to verify');
  expect(input.readers.readiness).not.toHaveBeenCalled();
});
test('interpreted and direct dispatch questions recheck pending approval without offering a unit',async()=>{
  const input=sample();
  const model=validateIviIntent({kind:'review',topic:'none',action:'assign',group:'requests',ordinal:-1});
  for(const intent of [reviewIntentFromModel(model,seed),resolveReviewIntent('Can we dispatch it?',seed)]){
    const result=await runIviTurn({...input,seed,intent});
    expect(result.answer.body).toContain('awaiting approval');
    expect(result.answer.openId).toBeUndefined();
  }
  expect(input.readers.readiness).not.toHaveBeenCalled();
  expect(input.readers.dispatchQueue).not.toHaveBeenCalled();
});
test('untrusted actions, missing group and hostile identifiers do not grant a read',async()=>{
  const input=sample();
  for(const intent of [{action:'delete',group:'requests'},{action:'why',group:'approvals'},{action:'inspect',index:88,group:'requests'}]){
    expect((await runIviTurn({...input,seed,intent})).answer.title).toBe('Access unavailable');
  }
  expect(input.readers.review).not.toHaveBeenCalled();
  expect(validateIviIntent({kind:'review',topic:'none',action:'open',group:'requests',ordinal:0,id:'unsafe'})).toBeNull();
});
