const {TextEncoder,TextDecoder}=require('util');
const originalEnv={...process.env};
const originalFetch=global.fetch,originalDecoder=global.TextDecoder;
const mockGetSession=jest.fn();
const guide={kind:'guide',topic:'fleet',action:'none',group:'auto',ordinal:-1};
function setup({enabled=true,demo=false,local=false}={}){
  jest.resetModules();
  process.env.REACT_APP_IVI_LIVE_GUIDE_ENABLED=String(enabled);
  process.env.REACT_APP_IVI_LANGUAGE_PREVIEW='false';
  process.env.REACT_APP_SUPABASE_URL='https://test.invalid';
  process.env.REACT_APP_SUPABASE_ANON_KEY='synthetic-anon';
  jest.doMock('../../../lib/supabase',()=>({localReviewEnabled:local,demoPreviewEnabled:demo,supabase:{auth:{getSession:mockGetSession}}}));
  mockGetSession.mockReset().mockResolvedValue({data:{session:{access_token:'synthetic-session'}}});
  global.TextDecoder=TextDecoder;
  global.fetch=jest.fn();
  return require('./iviIntentService');
}
function response(intent=guide){
  const read=jest.fn().mockResolvedValueOnce({done:false,value:new TextEncoder().encode(JSON.stringify({type:'intent',intent})+'\n')}).mockResolvedValueOnce({done:true});
  return {ok:true,headers:{get:()=> 'application/x-ndjson'},body:{getReader:()=>({read,cancel:async()=>{}})}};
}
afterEach(()=>{process.env={...originalEnv};global.fetch=originalFetch;global.TextDecoder=originalDecoder;jest.resetModules();jest.dontMock('../../../lib/supabase');});
test('live guide sends only public codes to the authenticated App receiver',async()=>{
  const {interpretIviQuestion}=setup();global.fetch.mockResolvedValue(response());
  expect(await interpretIviQuestion('Find ambulance for Jane Example, record AB1234')).toEqual(guide);
  const [url,options]=global.fetch.mock.calls[0];
  expect(url).toBe('https://test.invalid/functions/v1/ivi-intent');
  expect(JSON.parse(options.body)).toEqual({version:1,signals:['find','fleet'],activeTopic:'none'});
  expect(options.body).not.toMatch(/Jane|Example|AB1234/);
  expect(options.headers.authorization).toBe('Bearer synthetic-session');
  expect(options).toMatchObject({credentials:'omit',cache:'no-store',redirect:'error'});
  expect(mockGetSession).toHaveBeenCalledTimes(2);
  expect(global.fetch).toHaveBeenCalledTimes(1);
});
test('model review output cannot trigger a scoped read, and review input cannot access transport',async()=>{
  const {interpretIviQuestion}=setup();
  global.fetch.mockResolvedValue(response({kind:'review',topic:'none',action:'oldest',group:'requests',ordinal:-1}));
  expect(await interpretIviQuestion('Find ambulance')).toBeNull();
  expect(await interpretIviQuestion('Find ambulance',{context:'review'})).toBeNull();
  expect(global.fetch).toHaveBeenCalledTimes(1);
});
test.each([{enabled:false},{demo:true}])('disabled and demo cannot send live requests (%j)',async settings=>{
  const {interpretIviQuestion}=setup(settings);
  expect(await interpretIviQuestion('Find ambulance')).toBeNull();expect(global.fetch).not.toHaveBeenCalled();
});
test('no session, aborted and rejected text fail closed',async()=>{
  const {interpretIviQuestion}=setup();
  expect(await interpretIviQuestion('Do not dispatch ambulance')).toBeNull();
  expect(await interpretIviQuestion('Find ambulance for test@example.com')).toBeNull();
  const controller=new AbortController();controller.abort();
  expect(await interpretIviQuestion('Find ambulance',{signal:controller.signal})).toBeNull();
  mockGetSession.mockResolvedValue({data:{session:null}});
  expect(await interpretIviQuestion('Find ambulance')).toBeNull();expect(global.fetch).not.toHaveBeenCalled();
});

test('a session switch before terminal guidance discards the stale reply',async()=>{
  const {interpretIviQuestion}=setup();
  global.fetch.mockImplementation(async()=>{
    mockGetSession.mockResolvedValue({data:{session:{access_token:'different-session'}}});
    return response();
  });
  expect(await interpretIviQuestion('Find ambulance')).toBeNull();
  expect(mockGetSession).toHaveBeenCalledTimes(2);
  expect(global.fetch).toHaveBeenCalledTimes(1);
});


test.each([
  {data:{session:null}},
  {error:new Error('synthetic terminal session error'),data:{session:{access_token:'synthetic-session'}}},
])('missing or errored terminal session rejects guidance without another transport (%j)',async terminalSession=>{
  const {interpretIviQuestion}=setup();
  mockGetSession.mockResolvedValueOnce({data:{session:{access_token:'synthetic-session'}}})
    .mockResolvedValueOnce(terminalSession);
  global.fetch.mockResolvedValue(response());
  expect(await interpretIviQuestion('Find ambulance')).toBeNull();
  expect(mockGetSession).toHaveBeenCalledTimes(2);
  expect(global.fetch).toHaveBeenCalledTimes(1);
});
