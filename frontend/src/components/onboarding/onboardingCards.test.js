import {onboardingCards} from './onboardingCards';
const data={organizationMode:'new',organizationType:'hospital',organizationName:'Sample',contactEmail:'',address:'',city:'',state:'',documents:[]};
test('only the relevant decision is enabled; final stage still requires full canonical validity',()=>{
 expect(onboardingCards('organization',data).map(x=>[x.id,x.ready])).toEqual([['type',true],['name',true]]);
 expect(onboardingCards('organization',{...data,organizationMode:'existing'})[1].ready).toBe(false);
 expect(onboardingCards('organization',{...data,organizationMode:'existing',existingFacilityId:'sample',organizationType:'ambulance_service'})[1].ready).toBe(false);
 expect(onboardingCards('essentials',data).map(x=>x.ready)).toEqual([false,false,true]);
 expect(onboardingCards('essentials',{...data,contactEmail:'org@example.invalid',country:'NG',address:'12 Sample',city:'Lagos',state:'Lagos'}).map(x=>x.ready)).toEqual([true,true,true]);
 expect(onboardingCards('review',data).map(x=>x.id)).toEqual(['summary','evidence-intro','evidence','consent']);
 expect(onboardingCards('review',data)[2]).toMatchObject({title:'Add documents',detail:'Choose a document type.',ready:false});
});

test('verification guidance follows organization and claim pathway without invented required categories',()=>{
 expect(onboardingCards('review',data)[1]).toMatchObject({title:'Verify your hospital',detail:'Reviewers may request more evidence.',centered:true,ready:true});
 expect(onboardingCards('review',{...data,organizationType:'ambulance_service'})[1].title).toBe('Verify your ambulance service');
 expect(onboardingCards('review',{...data,organizationMode:'existing'})[1].title).toBe('Show your connection to this facility');
 expect(onboardingCards('review',data,true)[1].title).toBe('Prepare your updated evidence');
});

test('name step speaks to the selected organization without implying ambulance claims',()=>{
 expect(onboardingCards('organization',data)[1]).toMatchObject({title:'Find your hospital',detail:'You might already be on iVisit.'});
 expect(onboardingCards('organization',{...data,organizationType:'clinic'})[1].title).toBe('Find your clinic');
 expect(onboardingCards('organization',{...data,organizationType:'ambulance_service'})[1]).toMatchObject({title:'Name your ambulance service',detail:'Let’s get your team set up.'});
});

test('contact question carries chosen type and confirmed organization name',()=>{
 expect(onboardingCards('essentials',data)[0]).toMatchObject({title:'How can we reach your hospital?',detail:'Sample'});
 expect(onboardingCards('essentials',{...data,organizationType:'clinic',organizationMode:'existing',existingFacilityName:'Sample Clinic'})[0]).toMatchObject({title:'How can we reach your clinic?',detail:'Sample Clinic'});
 expect(onboardingCards('essentials',{...data,organizationType:'ambulance_service'})[0].title).toBe('How can we reach your ambulance service?');
});

test('location question keeps selected organization name and type',()=>{
 expect(onboardingCards('essentials',data)[1]).toMatchObject({title:'Where is your hospital?',detail:'Sample',ready:false});
 expect(onboardingCards('essentials',{...data,organizationType:'clinic',organizationMode:'existing',existingFacilityName:'Sample Clinic'})[1]).toMatchObject({title:'Where is your clinic?',detail:'Sample Clinic'});
});

test('review invites edits only when the registration is editable',()=>{
 expect(onboardingCards('review',data)[0].detail).toBe('Select any detail to make changes.');
 expect(onboardingCards('review',data,true)[0].detail).not.toContain('make changes');
});
