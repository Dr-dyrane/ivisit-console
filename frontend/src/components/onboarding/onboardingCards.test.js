import {onboardingCards} from './onboardingCards';
const data={organizationMode:'new',organizationType:'hospital',organizationName:'Sample',contactEmail:'',address:'',city:'',state:'',documents:[]};
test('only the relevant decision is enabled; final stage still requires full canonical validity',()=>{
 expect(onboardingCards('organization',data).map(x=>[x.id,x.ready])).toEqual([['type',true],['name',true]]);
 expect(onboardingCards('organization',{...data,organizationMode:'existing'})[1].ready).toBe(false);
 expect(onboardingCards('organization',{...data,organizationMode:'existing',existingFacilityId:'sample',organizationType:'ambulance_service'})[1].ready).toBe(false);
 expect(onboardingCards('essentials',data).map(x=>x.ready)).toEqual([false,false,true]);
 expect(onboardingCards('essentials',{...data,contactEmail:'org@example.invalid',address:'12 Sample',city:'Lagos',state:'Lagos'}).map(x=>x.ready)).toEqual([true,true,true]);
 expect(onboardingCards('review',data).map(x=>x.id)).toEqual(['summary','evidence','consent']);
 expect(onboardingCards('review',data)[1].ready).toBe(false);
});
