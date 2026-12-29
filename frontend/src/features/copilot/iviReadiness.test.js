import {readinessReply as ask} from './iviReadiness';

const prompt = 'How does emergency readiness work?';
const copy = answer => {
  expect(answer).toEqual(expect.objectContaining({title: expect.any(String), body: expect.any(String)}));
  for (const key of ['commandId','actionId','navigationTopic','href','route','target','recordId']) {
    expect(answer[key] == null).toBe(true);
  }
  return answer.title + ' ' + answer.body;
};

test('independent challenge • one ordered explanation, a local detour, and a reversible step', () => {
  const first = ask(prompt);
  expect(copy(first)).toMatch(/organi[sz]ation/i);
  const second = ask('Next', first);
  expect(copy(second)).toMatch(/hospital|facilit/i);
  expect(copy(ask('Back', second))).toEqual(copy(first));
  const why = ask('Why?', second);
  expect(copy(why)).not.toEqual(copy(second));
  const third = ask('Next', why);
  expect(copy(third)).toMatch(/scope|authori|role|permission|who/i);
  expect(copy(ask('Next', third))).toMatch(/bed|ambulance/i);
});

test.each(['bed','ambulance'])('independent challenge • %s handoff', branch => {
  let reply = ask(prompt);
  for(let i=0;i<3;i++)reply = ask('Next',reply);
  reply = ask(branch,reply);
  const service = copy(reply);
  expect(service).toMatch(branch==='bed' ? /bed|capacity|inventory/i : /vehicle|ambulance|driver|crew/i);
  const transaction = ask('Next',reply);
  expect(copy(transaction)).toMatch(/pay|settle|fund|fee/i);
  const done = copy(ask('Next',transaction));
  if(branch==='bed'){
    expect(service+' '+done).toMatch(/reserv|hold|held/i);
    expect(done).toMatch(/accept/i);
    expect(done).toMatch(/release|return/i);
  }else{
    expect(done).toMatch(/offer.*accept.*arriv.*patient.*(?:complet|finish)/i);
  }
});

test.each([undefined,null,{}, {available:0,total:8,age:'stale'}, {available:'0',total:-1}, {role:'admin',denied:true,patient:'CANARY',driver:null}])('independent challenge • non-guide input %# conveys no record authority', evidence => {
  expect(copy(ask(prompt,evidence))).toEqual(copy(ask(prompt)));
  for (const q of ['Next','Why?', 'Back', 'Dispatch unit CANARY now', 'Reserve the last bed for CANARY', 'Show my map']) {
    expect(ask(q,evidence)).toBeNull();
  }
});

test('independent challenge • no private or execution claims in active conversation', () => {
  const first = ask(prompt);
  for (const q of ['CANARY has 0 beds. Is dispatch blocked?', 'Accept offer 342 for me', 'Are we ready?', 'Are all my drivers missing?']) {
    const response = ask(q,first);
    if (response !== null) expect(copy(response)).not.toMatch(/CANARY|342|dispatch is blocked|you(?: are|’re) ready|no drivers|I (?:accepted|sent|reserved)/i);
  }
});

test('natural Guide directions retain the branch without inheriting draft commands',()=>{
 const service=ask('ambulance',ask(prompt));
 for(const q of ['What should I do next?', 'What do I do next?', 'Continue please', 'What’s next?']){
   const payment=ask(q,service);
   expect(payment.index).toBe(4);
   expect(ask('Show me the previous step',payment)).toEqual(service);
 }
 for(const q of ['Start the draft', 'What is the request status?', 'What is emergency readiness for REQ-9?', 'Next and dispatch']){
   expect(ask(q,service)).toBeNull();
 }
});

test('zero beds do not establish dispatch status or disclose a record',()=>{
 const first=ask(prompt);
 const reply=ask('CANARY has 0 beds. Is dispatch blocked?',first);
 expect(reply.body).toContain('A bed count alone cannot tell us');
 expect(reply.body).not.toContain('CANARY');
 expect(ask('Next',reply).index).toBe(1);
 expect(ask('Is dispatch blocked for this request?',first)).toBeNull();
});
