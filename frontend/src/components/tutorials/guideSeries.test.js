import {groupedGuideMedia,isRoleGuide,privateGuideGroup} from './guideSeries';

test('final private guides appear in existing categories with organization-only audience',()=>{
 const expected={
  'console-setup-facility':'Setup',
  'console-register-ambulance':'Setup',
  'console-map-hospital':'Operations',
  'console-payment-withdrawal-review':'Payments',
 };
 const ids=Object.keys(expected);
 for(const id of ids){
  expect(privateGuideGroup(id)).toBe(expected[id]);
  expect(isRoleGuide('org_admin',id)).toBe(true);
  expect(isRoleGuide('dispatcher',id)).toBe(false);
  expect(isRoleGuide('provider',id)).toBe(false);
  expect(isRoleGuide(null,id)).toBe(false);
 }
 const grouped=groupedGuideMedia(ids.map(id=>({id})));
 expect(Object.fromEntries(grouped.flatMap(({group,items})=>items.map(({id})=>[id,group])))).toEqual(expected);
 expect(isRoleGuide('dispatcher','console-ambulance-dispatch')).toBe(true);
 expect(isRoleGuide('org_admin','console-ambulance-dispatch')).toBe(false);
 expect(privateGuideGroup('console-first-beds')).toBe('Setup');
});

test('Driver Mission goes only to exact driver subtype without broadening the existing guide catalog',()=>{
 const mission='console-driver-mission';
 expect(isRoleGuide('provider',mission,'driver')).toBe(true);
 expect(isRoleGuide('provider',mission,'paramedic')).toBe(false);
 expect(isRoleGuide('provider',mission)).toBe(false);
 for(const role of ['admin','platform_admin','patient','org_admin','dispatcher',null])expect(isRoleGuide(role,mission,'driver')).toBe(false);
 expect(isRoleGuide('provider','console-first-beds','driver')).toBe(false);
 expect(isRoleGuide('provider','console-ambulance-dispatch','driver')).toBe(false);
 expect(isRoleGuide('dispatcher','console-ambulance-dispatch')).toBe(true);
 expect(isRoleGuide('org_admin','console-first-beds')).toBe(true);
});
