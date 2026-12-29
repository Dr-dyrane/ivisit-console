export const ONBOARDING_STORAGE_KEY = 'ivisit_onboarding_data_v2';
export const ONBOARDING_STEP_KEY = 'ivisit_onboarding_step_v2';

export const clearOnboardingDraftStorage = (storage = globalThis.sessionStorage) => {
  try {
    storage?.removeItem(ONBOARDING_STORAGE_KEY);
    storage?.removeItem(ONBOARDING_STEP_KEY);
    // The explicit storage argument is used by unit callers; live cleanup clears
    // the durable copy as well, on sign-out or successful submission.
    if(storage===globalThis.sessionStorage) globalThis.localStorage?.removeItem(ONBOARDING_RESUME_KEY);
  } catch {
    // Authentication state still clears when browser storage is unavailable.
  }
};

// Resume on the same browser while signed in. Do not persist credentials,
// evidence files, consent, or a Demo session into durable live storage.
export const ONBOARDING_RESUME_KEY = 'ivisit_onboarding_resume_v1';
const RESUME_FIELDS = ['organizationMode','organizationType','organizationName','facilitySearch','registrationDrafts','facilityLookup','existingFacilityId','existingFacilityName','existingFacilityAddress','registrationNumber','contactEmail','phone','country','district','address','city','state','claimNote'];
export const readOnboardingResume = (userId, demo, storage = globalThis.localStorage) => {
  if (!userId || demo) return null;
  try {
    const saved=JSON.parse(storage?.getItem(ONBOARDING_RESUME_KEY));
    if(saved?.ownerId!==userId || !Number.isInteger(saved.step) || saved.step<1 || saved.step>3 || !saved.data)return null;
    return {ownerId:userId,step:saved.step,card:Math.max(0,Number.isInteger(saved.card)?saved.card:0),data:Object.fromEntries(RESUME_FIELDS.filter(key=>typeof saved.data[key]==='string'||saved.data[key]===null).map(key=>[key,saved.data[key]]))};
  }catch{return null;}
};
export const writeOnboardingResume = (userId,demo,step,card,data,storage=globalThis.localStorage) => {
  if(!userId||demo||step<1||step>3)return false;
  try{
    storage?.setItem(ONBOARDING_RESUME_KEY,JSON.stringify({ownerId:userId,step,card,data:Object.fromEntries(RESUME_FIELDS.filter(key=>typeof data[key]==='string'||data[key]===null).map(key=>[key,data[key]]))}));
    return Boolean(storage);
  }catch{return false;}
};
