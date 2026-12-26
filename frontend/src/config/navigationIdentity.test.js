import {navigationIdentity,NAVIGATION_IDENTITY} from './navigationIdentity';
import {NAV_CONFIG} from './navigation';
import {consoleModuleRailItems} from './consoleModuleRail';
test('every menu and rail destination shares the existing dock path identity',()=>{
 const paths=[...NAV_CONFIG.main,...NAV_CONFIG.ops.items,...NAV_CONFIG.mgmt.items,...NAV_CONFIG.finance.items,...NAV_CONFIG.user.items,...Object.values(consoleModuleRailItems)];
 for(const item of paths){expect(NAVIGATION_IDENTITY[item.path]).toBeDefined();expect(item.icon).toBe(navigationIdentity(item.path).icon);}
 expect(new Set(Object.values(NAVIGATION_IDENTITY).map(v=>v.icon)).size).toBe(Object.keys(NAVIGATION_IDENTITY).length);
});

test('operational overflow destinations have a meaningful destination tone',()=>{for(const path of ['/analytics','/visits','/wallet','/insurance','/users','/organizations','/health-news','/support-tickets','/subscriptions','/pricing'])expect(navigationIdentity(path).tone).not.toBe('muted');});
