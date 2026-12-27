import {
  clearOnboardingDraftStorage,
  ONBOARDING_STEP_KEY,
  ONBOARDING_STORAGE_KEY,
} from './onboardingDraftStorage';

describe('onboarding draft storage', () => {
  it('clears both account-scoped onboarding keys on sign-out', () => {
    const storage = {
      removeItem: jest.fn(),
    };

    clearOnboardingDraftStorage(storage);

    expect(storage.removeItem).toHaveBeenNthCalledWith(1, ONBOARDING_STORAGE_KEY);
    expect(storage.removeItem).toHaveBeenNthCalledWith(2, ONBOARDING_STEP_KEY);
  });
});

describe('durable signed-in draft',()=>{
  const {readOnboardingResume,writeOnboardingResume,ONBOARDING_RESUME_KEY}=require('./onboardingDraftStorage');
  beforeEach(()=>{localStorage.clear();sessionStorage.clear();});
  it('restores only the same signed-in principal, and never credentials or evidence',()=>{
    expect(writeOnboardingResume('a',false,2,1,{organizationName:'Sample',contactEmail:'org@example.invalid',adminPassword:'secret',documents:[{file:'private'}],termsAccepted:true,adminEmail:'private'})).toBe(true);
    expect(readOnboardingResume('a',false)).toEqual({ownerId:'a',step:2,card:1,data:{organizationName:'Sample',contactEmail:'org@example.invalid'}});
    expect(readOnboardingResume('b',false)).toBeNull();
    expect(readOnboardingResume(null,false)).toBeNull();
    expect(readOnboardingResume('a',true)).toBeNull();
    expect(writeOnboardingResume('a',true,2,2,{organizationName:'Demo'})).toBe(false);
    expect(readOnboardingResume('a',false).card).toBe(1);
    clearOnboardingDraftStorage();
    expect(localStorage.getItem(ONBOARDING_RESUME_KEY)).toBeNull();
  });
});
