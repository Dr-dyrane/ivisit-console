import {getAccessibleNav,getMobileMenuNavigation} from './navigation';
test.each(['admin','org_admin','provider','dispatcher','sponsor','viewer'])('mobile menu preserves authorized destinations exactly once for %s',role=>{
 const nav=getAccessibleNav({role});
 const {primary,more}=getMobileMenuNavigation(nav);
 const menu=[...primary,...more];
 const manages=role==='admin'||role==='org_admin';
 expect(menu.filter(item=>item.path==='/doctors').map(item=>item.label)).toEqual(manages?['Roster']:[]);
 expect(menu.filter(item=>item.path==='/users').map(item=>item.label)).toEqual(manages?['Users']:[]);
 const actual=menu.map(item=>item.path);
 const expected=[...nav.main,...(nav.ops?.items||[]),...(nav.mgmt?.items||[]),...(nav.finance?.items||[])].map(item=>item.path);
 expect(new Set(actual).size).toBe(actual.length);
 expect([...actual].sort()).toEqual([...expected].sort());
});
test('hospital operator gets six direct destinations in approved order, then overflow',()=>{
 const {primary,more}=getMobileMenuNavigation(getAccessibleNav({role:'org_admin'}));
 expect(primary.map(x=>x.label)).toEqual(['Today','Hospitals','Requests','Live Map','Stats','Roster']);
 expect(more.map(x=>x.label)).toEqual(expect.arrayContaining(['Visits','Ambulances','Approvals','Pricing']));
});
