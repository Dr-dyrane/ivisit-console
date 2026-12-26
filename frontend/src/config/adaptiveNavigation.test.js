import { getAccessibleNav, getMobileMenuNavigation } from './navigation';
import { getPhoneNavigationItems } from './mobileNavigation';
import { adaptiveScope, adaptivePolicy, emptyNavigationHistory, recordNavigationVisit, navigationPreference,
  readNavigationHistory, writeNavigationHistory } from './adaptiveNavigation';

const make = (role, provider_type) => adaptivePolicy(getAccessibleNav({ role, provider_type }), role, provider_type);
const visits = (policy, paths, base = emptyNavigationHistory()) =>
  paths.reduce((state,path) => recordNavigationVisit(state,policy,path,1000000000),base);
const admin = make('admin');
const auth = { user:{id:'one'}, profile:{id:'one',role:'admin'}, assuranceState:{status:'satisfied'} };

test.each([['admin',undefined],['org_admin',undefined],['provider','doctor'],['provider','driver'],['dispatcher',undefined],['sponsor',undefined],['viewer',undefined]])('cold slate and access gate: %s %s', (role,type) => {
  const policy = make(role,type);
  const preference = navigationPreference(emptyNavigationHistory(),policy);
  expect(getPhoneNavigationItems(role,type,'/',preference)).toEqual(getPhoneNavigationItems(role,type,'/'));
  for (const path of ['/map','/visits','/pricing','/users','/hospitals','/settings']) {
    expect(getPhoneNavigationItems(role,type,path,preference).every(item => policy.allowedPaths.includes(item.path))).toBe(true);
  }
});

test('threshold, stable core, shared menu favorite and active override', () => {
  const first = visits(admin,['/pricing','/','/pricing']);
  expect(first.favoriteId).toBeNull();
  expect(recordNavigationVisit(first,admin,'/pricing')).toBe(first);
  const promoted = visits(admin,['/','/pricing'],first);
  const preference = navigationPreference(promoted,admin);
  expect(preference.favoritePath).toBe('/pricing');
  expect(getPhoneNavigationItems('admin',undefined,'/',preference).map(item=>item.path)).toEqual(['/','/hospitals','/pricing']);
  expect(getPhoneNavigationItems('admin',undefined,'/emergencies',preference).map(item=>item.path)).toEqual(['/','/hospitals','/emergencies']);
  expect(getPhoneNavigationItems('admin',undefined,'/search',preference).map(item=>item.path)).toEqual(['/','/hospitals','/pricing']);
  const menu = getMobileMenuNavigation(getAccessibleNav({role:'admin'}),preference);
  expect(menu.primary.map(item=>item.path)).toContain('/pricing');
  expect(new Set([...menu.primary,...menu.more].map(item=>item.id)).size).toBe(admin.items.length-1);
  const tied = visits(admin,['/users','/','/users','/','/users'],promoted);
  expect(tied.favoriteId).toBe('pricing');
  const expired = recordNavigationVisit(tied,admin,'/',1000000000+100*86400000);
  expect(expired.favoriteId).toBeNull();
});

test('storage scope isolates live/demo, user, role, provider and organization; reset clears scores', () => {
  const scope = adaptiveScope(auth,false);
  const learned = visits(admin,['/pricing','/','/pricing','/','/pricing']);
  writeNavigationHistory(scope,learned);
  expect(readNavigationHistory(scope,admin).favoriteId).toBe('pricing');
  for (const other of [adaptiveScope(auth,true),adaptiveScope({...auth,user:{id:'two'},profile:{...auth.profile,id:'two'}},false),
    adaptiveScope({...auth,profile:{...auth.profile,role:'org_admin'}},false),
    adaptiveScope({...auth,profile:{...auth.profile,provider_type:'driver'}},false),
    adaptiveScope({...auth,orgId:'two'},false)]) expect(readNavigationHistory(other,admin).favoriteId).toBeNull();
  expect(adaptiveScope({...auth,user:{id:'two'}},false)).toBeNull();
  writeNavigationHistory(scope,emptyNavigationHistory());
  expect(readNavigationHistory(scope,admin)).toEqual(emptyNavigationHistory());
});

test('unrecognized and unauthorized paths cannot be learned and query details are not stored', () => {
  const policy = make('viewer');
  const empty = emptyNavigationHistory();
  expect(visits(policy,['/pricing','/login','/notifications','/search','/hospitals?id=record','/unknown'])).toEqual(empty);
});
