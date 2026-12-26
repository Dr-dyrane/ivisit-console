import { canLaunchDemo, enterDemo, exitDemo, readHostedDemoSession, DEMO_SESSION_KEY } from './demoSession';

const admin = { user: { id:'a' }, profile: { id:'a', role:'admin' }, assuranceState: { status:'satisfied', checkedUserId:'a' }, loading:false };
const location = { protocol:'https:', hostname:'console.ivisit.ng', replace:jest.fn() };
beforeEach(() => { sessionStorage.clear(); location.replace.mockClear(); });
test('only the authenticated, assurance-satisfied platform administrator can enter', () => {
  expect(canLaunchDemo(admin)).toBe(true);
  for (const role of ['org_admin','provider','viewer','driver','patient','dispatcher']) {
    expect(canLaunchDemo({...admin, profile:{id:'a',role}})).toBe(false);
  }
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
  expect(location.replace).toHaveBeenLastCalledWith('/settings');
});
test('bad origin or role cannot launch and blocked storage fails closed', () => {
  expect(enterDemo(admin,{...location,hostname:'other.example'},sessionStorage)).toBe(false);
  expect(enterDemo({...admin,profile:{id:'a',role:'viewer'}},location,sessionStorage)).toBe(false);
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
  expect(skipsDemoReminder({...admin,profile:{id:'a',role:'viewer'}})).toBe(false);
  expect(skipsDemoReminder(admin,{getItem(){throw new Error('denied');}})).toBe(false);
  expect(rememberDemoPreference(admin,{setItem(){throw new Error('denied');}})).toBe(false);
  localStorage.clear();
});
