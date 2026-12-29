import { resolveStoredOnboardingDraft, safeOnboardingCursor, mergeOnboardingUpdates } from './OnboardingContext';

describe('onboarding draft ownership', () => {
  const currentUser = {
    id: 'current-user',
    email: 'current@example.com',
  };

  it('restores a draft only for the same authenticated account', () => {
    const stored = JSON.stringify({
      ownerId: currentUser.id,
      data: {
        adminEmail: currentUser.email,
        contactEmail: 'operations@example.com',
        organizationName: 'Current Organization',
      },
    });

    expect(resolveStoredOnboardingDraft(stored, currentUser)).toMatchObject({
      adminEmail: currentUser.email,
      contactEmail: 'operations@example.com',
      organizationName: 'Current Organization',
    });
  });

  it('resets another account draft and seeds only the current identity', () => {
    const stored = JSON.stringify({
      ownerId: 'previous-user',
      data: {
        adminEmail: 'previous@example.com',
        contactEmail: 'previous@example.com',
        organizationName: 'Previous Organization',
        existingFacilityId: 'previous-facility',
      },
    });

    expect(resolveStoredOnboardingDraft(stored, currentUser)).toMatchObject({
      adminEmail: currentUser.email,
      contactEmail: currentUser.email,
      organizationName: '',
      existingFacilityId: null,
    });
  });

  it('does not expose an authenticated draft after sign-out', () => {
    const stored = JSON.stringify({
      ownerId: 'previous-user',
      data: {
        adminEmail: 'previous@example.com',
        contactEmail: 'previous@example.com',
        organizationName: 'Previous Organization',
      },
    });

    expect(resolveStoredOnboardingDraft(stored, null)).toMatchObject({
      adminEmail: '',
      contactEmail: '',
      organizationName: '',
    });
  });

  it('discards legacy unowned drafts instead of assigning them to another account', () => {
    const stored = JSON.stringify({
      adminEmail: 'previous@example.com',
      contactEmail: 'previous@example.com',
      organizationName: 'Legacy Organization',
    });

    expect(resolveStoredOnboardingDraft(stored, currentUser)).toMatchObject({
      adminEmail: currentUser.email,
      contactEmail: currentUser.email,
      organizationName: '',
    });
  });
});

describe('onboarding edge cases', () => {
  const user={id:'same-user',email:'operator@example.invalid'};
  const draft=(data)=>resolveStoredOnboardingDraft(JSON.stringify({ownerId:user.id,data}),user);
  it('does not restore credentials, evidence, invalid enums or null strings',()=>{
    expect(draft({organizationName:null,organizationType:'admin',organizationMode:'existing',existingFacilityId:'x',documents:[{}],termsAccepted:true,adminPassword:'secret'})).toMatchObject({organizationName:'',organizationType:'',organizationMode:'new',existingFacilityId:null,documents:[],termsAccepted:false,adminPassword:''});
  });
  it('rewinds a corrupt cursor instead of skipping missing required fields',()=>{
    expect(safeOnboardingCursor(draft({organizationType:'hospital'}),3,999,true)).toEqual({step:1,card:1});
    expect(safeOnboardingCursor(draft({organizationType:'hospital',organizationName:'Hospital'}),3,2,true)).toEqual({step:2,card:1});
    const location={organizationType:'hospital',organizationName:'Hospital',address:'123 Test Street',city:'Lagos',state:'Lagos'};
    expect(safeOnboardingCursor(draft(location),3,2,true)).toEqual({step:2,card:1});
    expect(safeOnboardingCursor(draft({...location,country:'NG'}),3,2,true)).toEqual({step:3,card:0});
  });
  it('releases prior facility evidence and consent when changing selection, but keeps operator contact',()=>{
    const current={...draft({organizationType:'hospital',organizationMode:'existing',existingFacilityId:'old',organizationName:'Old',registrationNumber:'old-number',claimNote:'old claim',address:'Old Street'}),documents:[{file:{name:'old.pdf'}}],termsAccepted:true};
    expect(mergeOnboardingUpdates(current,{existingFacilityId:'new',existingFacilityName:'New'})).toMatchObject({existingFacilityId:'new',organizationName:'',registrationNumber:'',claimNote:'',address:'',documents:[],termsAccepted:false,contactEmail:user.email});
    expect(mergeOnboardingUpdates(current,{contactEmail:'changed@example.invalid'})).toMatchObject({documents:current.documents,termsAccepted:false});
    expect(mergeOnboardingUpdates(current,{existingFacilityId:'old'}).termsAccepted).toBe(true);
  });
});

it('retains independent registration path drafts and lookup feedback across a saved session',()=>{
  const user={id:'operator',email:'person@example.invalid'};
  const make=data=>resolveStoredOnboardingDraft(JSON.stringify({ownerId:user.id,data}),user);
  const lookup=JSON.stringify({'new hospital':{matches:[]}});
  const first={...make({organizationMode:'new',organizationType:'hospital',organizationName:'New Hospital',address:'1 New Road',city:'Lagos',state:'Lagos',facilityLookup:lookup}),documents:[{}],termsAccepted:true};
  const existing=mergeOnboardingUpdates(first,{organizationMode:'existing'});
  expect(existing).toMatchObject({facilitySearch:'New Hospital',organizationName:'',documents:[],termsAccepted:false,facilityLookup:lookup});
  const selected=mergeOnboardingUpdates(existing,{facilitySearch:'Existing',existingFacilityId:'id',existingFacilityName:'Existing',existingFacilityAddress:'1 Old Road',organizationName:'Existing Legal'});
  const restored=mergeOnboardingUpdates(make(selected),{organizationMode:'new'});
  expect(restored).toMatchObject({organizationName:'New Hospital',address:'1 New Road',existingFacilityId:null,facilityLookup:lookup});
  expect(mergeOnboardingUpdates(make(restored),{organizationMode:'existing'})).toMatchObject({facilitySearch:'Existing',existingFacilityId:'id',organizationName:'Existing Legal',termsAccepted:false});
});
