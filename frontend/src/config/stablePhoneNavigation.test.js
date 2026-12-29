import {getStablePhoneItems,isStablePhoneRoot} from './mobileNavigation';
import {checkRouteAccess} from './routes';

const cases=[['admin',null,'Hospitals','/hospitals'],['org_admin',null,'Hospitals','/hospitals'],['dispatcher',null,'Requests','/emergencies'],['provider','doctor','Requests','/emergencies'],['provider','driver','Requests','/emergencies'],['sponsor',null,'Stats','/analytics'],['viewer',null,'Settings','/settings']];
test.each(cases)('%s %s keeps an authorized stable workspace', (role,provider_type,label,path)=>{
 const access=p=>checkRouteAccess(p,{role,provider_type});
 expect(getStablePhoneItems(role,provider_type,access).map(i=>i.label)).toEqual([access('/map')?'Map':'Map unavailable','Today','Ask Ivi']);
 expect(isStablePhoneRoot('/',role,provider_type,access)).toBe(true);
 expect(isStablePhoneRoot('/search',role,provider_type,access)).toBe(true);
 expect(isStablePhoneRoot('/notifications',role,provider_type,access)).toBe(true);
 expect(isStablePhoneRoot(path,role,provider_type,access)).toBe(false);
 expect(isStablePhoneRoot('/wallet',role,provider_type,access)).toBe(false);
 expect(isStablePhoneRoot('/map',role,provider_type,access)).toBe(access('/map'));
 expect(isStablePhoneRoot('/hospitals',role,provider_type,access)).toBe(false);
});
test('no authorized primary slot is not replaced by an unauthorized route',()=>{
 expect(getStablePhoneItems('admin',null,()=>false)[0]).toMatchObject({disabled:true});
 expect(isStablePhoneRoot('/hospitals','admin',null,()=>false)).toBe(false);
});
