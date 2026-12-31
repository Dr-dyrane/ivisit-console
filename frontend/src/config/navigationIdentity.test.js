import {navigationIdentity,navigationDockGlyphId,navigationSpatialActionTone,NAVIGATION_IDENTITY} from './navigationIdentity';
import {NAV_CONFIG} from './navigation';
import {consoleModuleRailItems} from './consoleModuleRail';
test('every menu and rail destination shares the existing dock path identity',()=>{
 const paths=[...NAV_CONFIG.main,...NAV_CONFIG.ops.items,...NAV_CONFIG.mgmt.items,...NAV_CONFIG.finance.items,...NAV_CONFIG.user.items,...Object.values(consoleModuleRailItems)];
 for(const item of paths){expect(NAVIGATION_IDENTITY[item.path]).toBeDefined();expect(item.icon).toBe(navigationIdentity(item.path).icon);}
 expect(new Set(Object.values(NAVIGATION_IDENTITY).map(v=>v.icon)).size).toBe(Object.keys(NAVIGATION_IDENTITY).length);
});

test('operational overflow destinations have a meaningful destination tone',()=>{for(const path of ['/analytics','/visits','/wallet','/insurance','/users','/organizations','/health-news','/support-tickets','/subscriptions','/pricing'])expect(navigationIdentity(path).tone).not.toBe('muted');});

test('the route registry preserves all existing filled dock identities and aliases',()=>{
 const expected={
  '/':'today','/search':'search','/notifications':'notifications','/hospitals':'hospitals','/emergencies':'emergencies','/map':'map',
  '/analytics':'statistics','/doctors':'staff','/visits':'visits','/settings':'settings','/ambulances':'ambulances','/verification':'approvals',
  '/wallet':'payments','/insurance':'insurance','/users':'users','/organizations':'organizations','/health-news':'news','/support-tickets':'support',
  '/subscriptions':'subscriptions','/pricing':'pricing'
 };
 expect(Object.fromEntries(Object.keys(NAVIGATION_IDENTITY).map(path=>[path,navigationDockGlyphId(path)]))).toEqual(expected);
 for(const [alias,glyph] of Object.entries({home:'today',requests:'emergencies',analytics:'statistics',doctors:'staff',verification:'approvals',wallet:'payments',help:'support'})){
  expect(navigationDockGlyphId(alias)).toBe(glyph);
 }
 for(const key of ['unregistered','beds','toString','/hospitals?filter=open'])expect(navigationDockGlyphId(key)).toBeUndefined();
});

test('spatial action identity retains approved ink without changing the navigation palette',()=>{
 const expectedNavigation={
  '/':'muted','/search':'muted','/notifications':'muted','/hospitals':'success','/emergencies':'primary','/map':'success',
  '/analytics':'active','/doctors':'primary','/visits':'primary','/settings':'muted','/ambulances':'success','/verification':'primary',
  '/wallet':'success','/insurance':'primary','/users':'primary','/organizations':'active','/health-news':'primary','/support-tickets':'active',
  '/subscriptions':'primary','/pricing':'success'
 };
 expect(Object.fromEntries(Object.keys(NAVIGATION_IDENTITY).map(path=>[path,navigationIdentity(path).tone]))).toEqual(expectedNavigation);
 const expectedSpatial={...expectedNavigation,'/hospitals':'primary','/pricing':'warning'};
 expect(Object.fromEntries(Object.keys(NAVIGATION_IDENTITY).map(path=>[path,navigationSpatialActionTone(path)]))).toEqual(expectedSpatial);
 expect(navigationSpatialActionTone('/unregistered')).toBe('muted');
});
