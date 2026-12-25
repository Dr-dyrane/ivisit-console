import {getPhoneNavigationItems} from './mobileNavigation';
describe('phone dock middle destinations',()=>{
 it('keeps the core order on utility pages and morphs only the last workspace',()=>{
  for(const route of ['/','/search','/notifications','/hospitals','/emergencies']){
    expect(getPhoneNavigationItems('org_admin',undefined,route).map(x=>x.path)).toEqual(['/','/hospitals','/emergencies']);
  }
  expect(getPhoneNavigationItems('org_admin',undefined,'/map').map(x=>x.path)).toEqual(['/','/hospitals','/map']);
 });
 it('does not pad restricted viewer slates with unauthorized pages',()=>{
   expect(getPhoneNavigationItems('viewer',undefined,'/notifications').map(x=>x.path)).toEqual(['/','/settings']);
 });
});
