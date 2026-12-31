import { canLaunchDemo, enterDemo, exitDemo, readHostedDemoSession, readHostedDemoScope, demoPersonasForScope, DEMO_SESSION_KEY } from './demoSession';

const admin = { user: { id:'a' }, profile: { id:'a', role:'admin' }, assuranceState: { status:'satisfied', checkedUserId:'a' }, loading:false };
const location = { protocol:'https:', hostname:'console.ivisit.ng', replace:jest.fn() };
beforeEach(() => { sessionStorage.clear(); location.replace.mockClear(); });
test('every supported verified Console principal can enter only its role scope', () => {
  expect(canLaunchDemo(admin)).toBe(true);
  for (const role of ['org_admin','provider','viewer','patient','dispatcher','sponsor']) {
    expect(canLaunchDemo({...admin, profile:{id:'a',role}})).toBe(true);
  }
  for (const role of ['driver','unknown',null]) expect(canLaunchDemo({...admin,profile:{id:'a',role}})).toBe(false);
  expect(canLaunchDemo({...admin,profile:{id:'a',role:'org_admin',is_active:false}})).toBe(false);
  expect(canLaunchDemo({...admin,profile:{id:'a',role:'provider',staff_departed_at:'2026-12-01'}})).toBe(false);
  expect(canLaunchDemo({...admin, assuranceState:{status:'mfa_required', checkedUserId:'a'}})).toBe(false);
  expect(canLaunchDemo({...admin, profile:{id:'b',role:'admin'}})).toBe(false);
  expect(canLaunchDemo({...admin, loading:true})).toBe(false);
});
test('entry and exit switch document mode without changing auth storage', () => {
  sessionStorage.setItem('auth-example','unchanged');
  expect(enterDemo(admin,location,sessionStorage)).toBe(true);
  expect(readHostedDemoSession(location,sessionStorage)).toBe(true);
  expect(location.replace).toHaveBeenCalledWith('/');
  expect(exitDemo(location,sessionStorage)).toBe(true);
  expect(readHostedDemoSession(location,sessionStorage)).toBe(false);
  expect(sessionStorage.getItem('auth-example')).toBe('unchanged');
  expect(location.replace).toHaveBeenLastCalledWith('/');
});
test('bad origin or role cannot launch and blocked storage fails closed', () => {
  expect(enterDemo(admin,{...location,hostname:'other.example'},sessionStorage)).toBe(false);
  expect(enterDemo({...admin,profile:{id:'a',role:'unknown'}},location,sessionStorage)).toBe(false);
  expect(enterDemo(admin,location,{setItem(){throw new Error('blocked');}})).toBe(false);
  expect(sessionStorage.getItem(DEMO_SESSION_KEY)).toBeNull();
  expect(location.replace).not.toHaveBeenCalled();
});

test('failed document navigation restores the current mode marker', () => {
  const failingLocation = {...location,replace(){throw new Error('navigation blocked');}};
  expect(enterDemo(admin,failingLocation,sessionStorage)).toBe(false);
  expect(readHostedDemoSession(location,sessionStorage)).toBe(false);
  sessionStorage.setItem(DEMO_SESSION_KEY,'synthetic');
  expect(exitDemo(failingLocation,sessionStorage)).toBe(false);
  expect(readHostedDemoSession(location,sessionStorage)).toBe(true);
});
test('reminder preference is explicit, verified-principal scoped and never grants authority', () => {
  const {skipsDemoReminder,rememberDemoPreference}=require('./demoSession');
  localStorage.clear();
  const other={...admin,user:{id:'b'},profile:{id:'b',role:'admin'},assuranceState:{status:'satisfied',checkedUserId:'b'}};
  expect(skipsDemoReminder(admin)).toBe(false);
  expect(rememberDemoPreference(admin)).toBe(true);
  expect(skipsDemoReminder(admin)).toBe(true);
  expect(skipsDemoReminder(other)).toBe(false);
  expect(skipsDemoReminder({...admin,profile:{id:'a',role:'unknown'}})).toBe(false);
  expect(skipsDemoReminder(admin,{getItem(){throw new Error('denied');}})).toBe(false);
  expect(rememberDemoPreference(admin,{setItem(){throw new Error('denied');}})).toBe(false);
  localStorage.clear();
});

test('organization demo is subordinate-only; specialist, dispatcher, sponsor and viewer cannot switch to unrelated roles',()=>{
 expect(demoPersonasForScope('admin')).toContain('org_admin');
 expect(demoPersonasForScope('org_admin')).toEqual(expect.arrayContaining(['org_admin','dispatcher','doctor','driver','viewer']));
 for(const denied of ['admin','sponsor','patient']) expect(demoPersonasForScope('org_admin')).not.toContain(denied);
 for(const role of ['provider','driver','doctor','dispatcher','sponsor','viewer','patient']) expect(demoPersonasForScope(role)).toEqual([role]);
 const driver={...admin,profile:{id:'a',role:'provider',provider_type:'driver'}};
 expect(enterDemo(driver,location,sessionStorage)).toBe(true);expect(readHostedDemoScope(location,sessionStorage)).toBe('driver');
 expect(enterDemo({...admin,profile:{id:'a',role:'org_admin'}},location,sessionStorage)).toBe(true);expect(readHostedDemoScope(location,sessionStorage)).toBe('org_admin');
 sessionStorage.setItem(DEMO_SESSION_KEY,'synthetic:v2:unknown');
 expect(readHostedDemoScope(location,sessionStorage)).toBe('viewer');expect(readHostedDemoSession(location,sessionStorage)).toBe(true);
});

test.each(['/','/settings','/hospitals','/map','/emergencies','/wallet'])('exit restores original live page %s, not current demo page',path=>{
 const entry={...location,pathname:path,search:'?private=1',hash:'#private'};
 expect(enterDemo(admin,entry,sessionStorage)).toBe(true);
 expect(readHostedDemoScope(entry,sessionStorage)).toBe('admin');
 expect(sessionStorage.getItem(DEMO_SESSION_KEY)).not.toContain('private');
 expect(exitDemo({...location,pathname:'/doctors'},sessionStorage)).toBe(true);
 expect(location.replace).toHaveBeenLastCalledWith(path);
});
test.each(['synthetic','synthetic:v2:org_admin','synthetic:v2:admin://other.example','synthetic:v2:admin:/login','synthetic:v2:admin:/map?secret=1','synthetic:v2:unknown:/settings','synthetic:v2:admin:/not-a-route','synthetic:v2:admin:https://evil.test'])('legacy or invalid destination falls back safely: %s',marker=>{
 sessionStorage.setItem(DEMO_SESSION_KEY,marker);
 expect(readHostedDemoSession(location,sessionStorage)).toBe(true);
 expect(exitDemo(location,sessionStorage)).toBe(true);
 expect(location.replace).toHaveBeenLastCalledWith('/');
});
test('navigation failure restores exact original scope and destination',()=>{
 expect(enterDemo(admin,{...location,pathname:'/hospitals'},sessionStorage)).toBe(true);
 const marker=sessionStorage.getItem(DEMO_SESSION_KEY);
 expect(exitDemo({...location,replace(){throw Error('blocked');}},sessionStorage)).toBe(false);
 expect(sessionStorage.getItem(DEMO_SESSION_KEY)).toBe(marker);
 expect(exitDemo(location,sessionStorage)).toBe(true);
 expect(location.replace).toHaveBeenLastCalledWith('/hospitals');
});
