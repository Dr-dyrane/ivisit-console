'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { oauthReturnMessage } from '../services/entryOAuth';
import { onboardingService } from '../services/onboardingService';
import { loadRegistrationDraft, saveRegistrationDraft, sanitizeRegistrationForm } from '../services/registrationDraftService';
import { useAuth } from './AuthContext';
import { onboardingCards } from '../components/onboarding/onboardingCards';
import { demoPreviewEnabled } from '../lib/supabase';
import {
  clearOnboardingDraftStorage,
  ONBOARDING_STEP_KEY,
  ONBOARDING_STORAGE_KEY,
  readOnboardingResume, writeOnboardingResume,
} from './onboardingDraftStorage';

export const ONBOARDING_STEPS = [
  { id: 'account', title: 'Account', description: 'Secure your administrator access' },
  { id: 'organization', title: 'Organization', description: 'Choose the organization you are registering' },
  { id: 'essentials', title: 'Essentials', description: 'Add the details needed for review' },
  { id: 'review', title: 'Review', description: 'Confirm and submit your registration' },
];

const INITIAL_FORM_DATA = {
  adminEmail: '',
  adminPassword: '',
  adminFullName: '',
  organizationMode: 'new',
  organizationType: '',
  organizationName: '',
  facilitySearch: '',
  registrationDrafts: '',
  facilityLookup: '',
  existingFacilityId: null,
  existingFacilityName: '',
  existingFacilityAddress: '',
  claimNote: '',
  registrationNumber: '',
  contactEmail: '',
  phone: '',
  country: '', district: '',
  address: '',
  city: '',
  state: '',
  location: null,
  documents: [],
  termsAccepted: false,
};

const OnboardingContext = createContext(null);

export const useOnboarding = () => {
  const context = useContext(OnboardingContext);
  if (!context) throw new Error('useOnboarding must be used within OnboardingProvider');
  return context;
};

const parseStoredDraft = (stored) => {
  if (!stored) return { ownerId: null, data: null, legacy: false };
  let parsed;
  try { parsed = JSON.parse(stored); } catch { return { ownerId: null, data: null, legacy: true }; }
  if (parsed?.data && typeof parsed.data === 'object') {
    return {
      ownerId: typeof parsed.ownerId === 'string' ? parsed.ownerId : null,
      data: parsed.data,
      legacy: false,
    };
  }
  return { ownerId: null, data: parsed, legacy: true };
};

export const resolveStoredOnboardingDraft = (stored, user = null) => {
  const { ownerId, data, legacy } = parseStoredDraft(stored);
  const userId = user?.id || null;
  const userEmail = String(user?.email || '');

  if (legacy || (userId && ownerId !== userId) || (!userId && ownerId)) {
    return {
      ...INITIAL_FORM_DATA,
      adminEmail: userEmail,
      contactEmail: userEmail,
    };
  }

  const safe = Object.fromEntries(Object.entries(INITIAL_FORM_DATA).filter(([key, value]) =>
    typeof value === 'string' && !['adminPassword','organizationMode','organizationType'].includes(key) && typeof data?.[key] === 'string'
  ).map(([key]) => [key,data[key]]));
  const organizationType = ['hospital','clinic','ambulance_service'].includes(data?.organizationType) ? data.organizationType : '';
  const existing = data?.organizationMode === 'existing' && ['hospital','clinic'].includes(organizationType);
  return data
    ? { ...INITIAL_FORM_DATA, adminEmail: userEmail, contactEmail: userEmail, ...safe, organizationType,
        organizationMode: existing ? 'existing' : 'new',
        existingFacilityId: existing && typeof data.existingFacilityId === 'string' ? data.existingFacilityId : null,
        ...(existing ? {} : { existingFacilityName:'', existingFacilityAddress:'', claimNote:'' }) }
    : {
      ...INITIAL_FORM_DATA,
      adminEmail: userEmail,
      contactEmail: userEmail,
    };
};


// A changed registration target cannot inherit evidence or a previous consent.
// Contact information belongs to the operator and remains reusable.
export function mergeOnboardingUpdates(current, updates) {
  const changed = key => Object.prototype.hasOwnProperty.call(updates,key) && updates[key] !== current[key];
  const targetChanged = ['organizationType','organizationMode','existingFacilityId'].some(changed);
  const nameChanged = changed('organizationName') && String(current.organizationName).trim() !== String(updates.organizationName).trim();
  // A tab switch parks the other target's non-sensitive draft rather than
  // destroying it. Evidence and consent never travel to a different target.
  const fields = ['organizationName','facilitySearch','existingFacilityId','existingFacilityName','existingFacilityAddress','country','district','address','city','state','registrationNumber','claimNote'];
  let drafts = {};
  try { drafts = JSON.parse(current.registrationDrafts || '{}') || {}; } catch {}
  const capture = data => Object.fromEntries(fields.map(key=>[key,typeof data[key]==='string'||data[key]===null?data[key]:INITIAL_FORM_DATA[key]]));
  let reset = targetChanged && (current.organizationType || current.existingFacilityId)
    ? { organizationName:'', country:'', district:'', address:'', city:'', state:'', registrationNumber:'', claimNote:'', location:null, documents:[] }
    : nameChanged && current.documents.length ? { documents:[] } : {};
  if (changed('organizationMode') && !changed('organizationType')) {
    drafts[current.organizationMode] = capture(current);
    const restored = drafts[updates.organizationMode];
    reset = {...capture(INITIAL_FORM_DATA), ...capture(restored || {}), documents:[], location:null,
      registrationDrafts:JSON.stringify(drafts)};
    if (!restored && updates.organizationMode==='existing') reset.facilitySearch=current.organizationName;
    if (updates.organizationMode==='new') Object.assign(reset,{existingFacilityId:null,existingFacilityName:'',existingFacilityAddress:''});
  } else if (changed('organizationType')) {
    reset = {...reset, registrationDrafts:'', facilityLookup:''};
  }
  const next = {...current,...reset,...updates};
  if (Object.keys(updates).some(key=>!['termsAccepted','facilityLookup'].includes(key) && changed(key))) next.termsAccepted = false;
  return next;
}

export function safeOnboardingCursor(data, requestedStep, requestedCard, signedIn) {
  if (!signedIn) return {step:0,card:0};
  const step = Math.min(3,Math.max(1,Number.isInteger(requestedStep)?requestedStep:1));
  for (let index=1; index<=step; index++) {
    const cards=onboardingCards(ONBOARDING_STEPS[index].id,data);
    const card=index===step ? Math.min(cards.length-1,Math.max(0,Number.isInteger(requestedCard)?requestedCard:0)) : cards.length-1;
    if (index===3) return {step:3,card:0};
    const incomplete=cards.findIndex((item,i)=>i<=card&&!item.ready);
    if(incomplete>=0) return {step:index,card:incomplete};
    if(index===step)return {step,card};
  }
  return {step:1,card:0};
}

const readStoredData = (user,demo) => {
  try {
    const stored = sessionStorage.getItem(ONBOARDING_STORAGE_KEY);
    if (Boolean(JSON.parse(stored || 'null')?.demo) !== demo) return resolveStoredOnboardingDraft(null,user);
    return resolveStoredOnboardingDraft(stored, user);
  } catch {
    return resolveStoredOnboardingDraft(null, user);
  }
};

const readStoredStep = (user,demo) => {
  try {
    const raw=sessionStorage.getItem(ONBOARDING_STORAGE_KEY);
    if(Boolean(JSON.parse(raw || 'null')?.demo)!==demo)return user?1:0;
    const { ownerId, legacy } = parseStoredDraft(raw);
    const userId = user?.id || null;
    if (legacy || (userId && ownerId !== userId) || (!userId && ownerId)) {
      return userId ? 1 : 0;
    }
    const stored = Number.parseInt(sessionStorage.getItem(ONBOARDING_STEP_KEY), 10);
    return Number.isInteger(stored) && stored >= 0 && stored < ONBOARDING_STEPS.length ? stored : 0;
  } catch {
    return user ? 1 : 0;
  }
};

const registrationDraftKey=(step,card,form)=>JSON.stringify([step,card,sanitizeRegistrationForm(form),
  form.documents.map(item=>[item.storagePath,item.documentType,item.file?.name,item.file?.size,item.file?.type,item.file?.lastModified])]);

export const OnboardingProvider = ({ children, correctionMode = false }) => {
  const navigate = useNavigate();
  const { user, profile, refreshProfile, isIsolatedDemo } = useAuth();
  const demo = Boolean(isIsolatedDemo || demoPreviewEnabled);
  const resume = useRef(!correctionMode ? readOnboardingResume(user?.id, demo) : null);
  const submittingRef = useRef(false);
  const correctionLoadedRef = useRef(false);

  const initial = useRef(null);
  if (!initial.current) {
    const saved = resume.current;
    const data = saved ? resolveStoredOnboardingDraft(JSON.stringify(saved),user) : readStoredData(user,demo);
    const step = saved?.step ?? readStoredStep(user,demo);
    let card = saved?.card ?? 0;
    if (!saved) {
      try {
        const stored=JSON.parse(sessionStorage.getItem(ONBOARDING_STORAGE_KEY));
        if(stored?.ownerId===(user?.id||null) && Boolean(stored.demo)===demo && stored.step===step) card=stored.card;
      } catch {}
    }
    initial.current = {data,...safeOnboardingCursor(data,step,card,Boolean(user))};
  }
  const [currentStep, setCurrentStep] = useState(initial.current.step);
  const [reviewEdit, setReviewEdit] = useState(false);
  const [cardIndex, setCardIndexState] = useState(initial.current.card);
  const [formData, setFormData] = useState(initial.current.data);
  const [resumeSaved,setResumeSaved] = useState(false);
  const remoteDraft=Boolean(user&&!demo&&!correctionMode);
  const [draftPhase,setDraftPhase]=useState(remoteDraft?'loading':'ready');
  const [draftAttempt,setDraftAttempt]=useState(0);
  const saveTail=useRef(Promise.resolve());
  const pendingSave=useRef(null);
  const latestDraftKey=useRef('');
  const savedDraftKey=useRef('');
  const lastDraftCursor=useRef('');
  const [stepValidity, setStepValidity] = useState({
    account: Boolean(user),
    organization: false,
    essentials: false,
    review: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [direction, setDirection] = useState(0);
  const [confirmationRequired, setConfirmationRequired] = useState(false);
  const [flowError, setFlowError] = useState(() => user ? '' : oauthReturnMessage(window.location));
  const [demoCompleted, setDemoCompleted] = useState(false);
  const [submissionUncertain, setSubmissionUncertain] = useState(false);
  const mounted = useRef(true);
  useEffect(()=>{mounted.current=true;return ()=>{mounted.current=false;};},[]);
  const retryRegistrationDraft=useCallback(()=>setDraftAttempt(v=>v+1),[]);
  useEffect(()=>{
    if(!remoteDraft)return;
    let active=true;
    setDraftPhase('loading');
    loadRegistrationDraft(user.id).then(saved=>{
      if(!active||!mounted.current)return;
      if(saved){
        const restored={...resolveStoredOnboardingDraft(JSON.stringify({ownerId:user.id,data:saved.form}),user),
          location:saved.form.location||null,documents:saved.documentItems,termsAccepted:false};
        const cursor=safeOnboardingCursor(restored,saved.step,saved.card,true);
        if(cursor.step===3)cursor.card=Math.min(saved.card,restored.documents.length?3:2);
        savedDraftKey.current=registrationDraftKey(cursor.step,cursor.card,restored);
        setFormData(restored);setCurrentStep(cursor.step);setCardIndexState(cursor.card);setResumeSaved(true);
      }
      setDraftPhase('ready');
    }).catch(()=>{if(active&&mounted.current){setDraftPhase('failed');setResumeSaved(false);}});
    return()=>{active=false;};
  },[remoteDraft,user?.id,draftAttempt]);
  const setCardIndex = useCallback((index, motionDirection) => {
    setFlowError('');
    setDirection(motionDirection ?? (index < cardIndex ? -1 : 1));
    setCardIndexState(index);
  }, [cardIndex]);

  const restartDemo = useCallback(() => {
    if (!demo) return;
    setDemoCompleted(false);
    setReviewEdit(false);
    setFlowError('');
    if (correctionMode) { setFormData(current=>({...current,documents:[],termsAccepted:false})); setCardIndex(0); return; }
    setFormData({...INITIAL_FORM_DATA, adminEmail: user?.email || '', contactEmail: user?.email || ''});
    setStepValidity({account: Boolean(user), organization: false, essentials: false, review: false});
    setDirection(-1);
    setCurrentStep(user ? 1 : 0);
    setCardIndex(0);
  }, [demo, user, correctionMode, setCardIndex]);
  const [isPreparingCorrection, setIsPreparingCorrection] = useState(correctionMode);
  const [correctionLoadFailed, setCorrectionLoadFailed] = useState(false);
  const [correctionAccessDenied, setCorrectionAccessDenied] = useState(false);
  const [correctionAttempt, setCorrectionAttempt] = useState(0);
  const retryCorrection = useCallback(() => {
    correctionLoadedRef.current = false;
    setCorrectionLoadFailed(false);
    setCorrectionAccessDenied(false);
    setIsPreparingCorrection(true);
    setCorrectionAttempt(attempt => attempt + 1);
  }, []);

  useEffect(() => {
    if (!correctionMode || !user || correctionLoadedRef.current) return;
    correctionLoadedRef.current = true;
    setIsPreparingCorrection(true);
    setCorrectionLoadFailed(false);
    setFlowError('');

    onboardingService.getCorrectionDraft()
      .then((draft) => {
        setFormData({
          ...INITIAL_FORM_DATA,
          ...draft,
          adminEmail: user.email || '',
          adminFullName: profile?.full_name || profile?.username || '',
          documents: [],
          termsAccepted: false,
        });
        setStepValidity({
          account: true,
          organization: true,
          essentials: true,
          review: false,
        });
        setDirection(1);
        setCardIndex(0);
        setCurrentStep(3);
      })
      .catch(error => {
        setCorrectionAccessDenied(error?.code==='CORRECTION_NOT_OWNER');
        setCorrectionLoadFailed(true);
      })
      .finally(() => {
        setIsPreparingCorrection(false);
      });
  }, [correctionAttempt, correctionMode, profile?.full_name, profile?.username, user]);

  useEffect(() => {
    if (user) {
      setStepValidity((current) => ({ ...current, account: true }));
      setFormData((current) => ({
        ...current,
        adminEmail: current.adminEmail || user.email || '',
        contactEmail: current.contactEmail || user.email || '',
      }));
      if (currentStep === 0) setCurrentStep(1);
    } else if (currentStep > 0) {
      setCurrentStep(0);
    }
  }, [currentStep, user]);

  useEffect(() => {
    try {
      const persisted = { ...formData, adminPassword: '', documents: [], termsAccepted: false };
      delete persisted.correctionReason;
      sessionStorage.setItem(ONBOARDING_STORAGE_KEY, JSON.stringify({
        ownerId: user?.id || null, demo,
        step: currentStep, card: cardIndex,
        data: persisted,
      }));
    } catch {
      // Registration remains usable when browser storage is unavailable.
    }
  }, [formData, user?.id, currentStep, cardIndex, demo, correctionMode]);

  useEffect(() => {
    try {
      sessionStorage.setItem(ONBOARDING_STEP_KEY, String(currentStep));
    } catch {
      // Registration remains usable when browser storage is unavailable.
    }
  }, [currentStep]);

  useEffect(() => {
    if (!correctionMode) {
      const local=writeOnboardingResume(user?.id,demo,currentStep,cardIndex,formData);
      if(!remoteDraft)setResumeSaved(local);
    }
  }, [correctionMode,user?.id,demo,currentStep,cardIndex,formData,remoteDraft]);

  const currentStepConfig = ONBOARDING_STEPS[currentStep];
  const isFirstStep = currentStep === 0;
  const isLastStep = currentStep === ONBOARDING_STEPS.length - 1;
  const isCurrentStepValid = Boolean(stepValidity[currentStepConfig.id]);
  const progressPercent = ((currentStep + 1) / ONBOARDING_STEPS.length) * 100;

  const updateFormData = useCallback((updates) => {
    setFlowError('');
    setFormData((current) => mergeOnboardingUpdates(current,updates));
  }, []);

  const setStepValid = useCallback((stepId, valid) => {
    setStepValidity((current) => ({ ...current, [stepId]: Boolean(valid) }));
  }, []);

  const goNext = useCallback(() => {
    if (currentStep >= ONBOARDING_STEPS.length - 1) return;
    setFlowError('');
    setDirection(1);
    setCardIndexState(0);
    setCurrentStep(currentStep + 1);
  }, [currentStep]);

  const goPrev = useCallback(() => {
    const minimumStep = correctionMode ? 3 : user ? 1 : 0;
    if (currentStep <= minimumStep) return;
    setFlowError('');
    setReviewEdit(false);
    setDirection(-1);
    setCardIndexState(0);
    setCurrentStep(currentStep - 1);
  }, [correctionMode, currentStep, user]);

  const goToStep = useCallback((stepIndex, targetCard=0, fromReview=false) => {
    const minimumStep = correctionMode ? 3 : user ? 1 : 0;
    if (stepIndex < minimumStep || stepIndex >= currentStep) return;
    setDirection(-1);
    setReviewEdit(fromReview && currentStep===3 && !correctionMode);
    setCardIndexState(targetCard);
    setCurrentStep(stepIndex);
  }, [correctionMode, currentStep, user]);

  const finishReviewEdit = useCallback(() => {
    if (!reviewEdit) return false;
    const target = safeOnboardingCursor(formData,3,0,true);
    setReviewEdit(false);
    setDirection(1);
    setCurrentStep(target.step);
    setCardIndexState(target.card);
    return true;
  }, [reviewEdit,formData]);

  const beginSubmitting = useCallback(() => {
    if (submittingRef.current) return false;
    submittingRef.current = true;
    setIsSubmitting(true);
    setFlowError('');
    return true;
  }, []);

  const endSubmitting = useCallback(() => {
    submittingRef.current = false;
    setIsSubmitting(false);
  }, []);

  const draftKey=registrationDraftKey(currentStep,cardIndex,formData);
  latestDraftKey.current=draftKey;
  const queueDraftSave=useCallback((force=false)=>{
    if(!remoteDraft||draftPhase!=='ready')return Promise.resolve(null);
    const snapshot=formData,key=draftKey;
    if(pendingSave.current?.key===key){
      if(force)pendingSave.current.force=true;
      return pendingSave.current.promise;
    }
    const record={key,force,promise:null};
    const next=saveTail.current.catch(()=>{}).then(async()=>{
      if(!mounted.current||(!record.force&&submittingRef.current))return null;
      if(!record.force&&savedDraftKey.current===key)return null;
      const receipt=await saveRegistrationDraft(user.id,currentStep,cardIndex,snapshot);
      savedDraftKey.current=key;
      if(mounted.current&&latestDraftKey.current===key)setResumeSaved(true);
      return receipt;
    }).finally(()=>{if(pendingSave.current===record)pendingSave.current=null;});
    record.promise=next;pendingSave.current=record;saveTail.current=next;
    return next;
  },[remoteDraft,draftPhase,formData,draftKey,user?.id,currentStep,cardIndex]);
  useEffect(()=>{
    if(!remoteDraft||draftPhase!=='ready'||isSubmitting||submissionUncertain||currentStep<1||savedDraftKey.current===draftKey)return;
    setResumeSaved(false);
    const cursor=currentStep+':'+cardIndex;
    const delay=lastDraftCursor.current===cursor?550:0;
    lastDraftCursor.current=cursor;
    const timer=setTimeout(()=>queueDraftSave().catch(()=>{if(mounted.current)setResumeSaved(false);}),delay);
    return()=>clearTimeout(timer);
  },[remoteDraft,draftPhase,draftKey,isSubmitting,submissionUncertain,currentStep,cardIndex,queueDraftSave]);
  const saveProgress=useCallback(async()=>{
    if(demo)return true;
    if(!beginSubmitting())return false;
    try{
      const saved=await queueDraftSave(true);
      if(!saved||savedDraftKey.current!==latestDraftKey.current)throw new Error('Your progress changed while saving. Try again.');
      return true;
    }catch(error){setFlowError(error.message);setResumeSaved(false);return false;}
    finally{endSubmitting();}
  },[demo,beginSubmitting,endSubmitting,queueDraftSave]);
  const createAdminAccount = useCallback(async () => {
    if (!beginSubmitting()) return null;
    setConfirmationRequired(false);
    try {
      const result = await onboardingService.createAdminAccount(formData);
      if (result.accountReady) {
        setStepValidity((current) => ({ ...current, account: true }));
        goNext();
      } else if (result.confirmationRequired) {
        setConfirmationRequired(true);
      }
      return result;
    } catch (error) {
      setFlowError(error.message);
      return null;
    } finally {
      endSubmitting();
    }
  }, [beginSubmitting, endSubmitting, formData, goNext]);

  const signInWithProvider = useCallback(async (provider) => {
    if (!beginSubmitting()) return;
    try {
      await onboardingService.signInWithProvider(provider);
    } catch (error) {
      setFlowError(error.message);
      endSubmitting();
    }
  }, [beginSubmitting, endSubmitting]);

  const submitOnboarding = useCallback(async () => {
    if (submissionUncertain || !stepValidity.review || (correctionMode && (isPreparingCorrection || correctionLoadFailed))) return null;
    if (!beginSubmitting()) return null;
    try {
      if (demo) {
        // Practice completion only: do not call storage, provisioning, refresh
        // identity, or manufacture a live provisioning receipt.
        if (!formData.termsAccepted || !stepValidity.review) return null;
        setDemoCompleted(true);
        return null;
      }
      const saved=remoteDraft?await queueDraftSave(true):null;
      if(remoteDraft&&!saved)throw new Error('Your progress could not be saved. Try again.');
      const result=await onboardingService.submitOnboarding(formData,saved);
      if (!mounted.current) return null;
      try {
        clearOnboardingDraftStorage();
      } catch {
        // The backend result remains canonical when local cleanup is unavailable.
      }
      toast.success('Registration submitted');
      navigate('/onboarding-success', { replace: true, state: { result } });
      void refreshProfile();
      return result;
    } catch (error) {
      if (error.code === 'PROVISIONING_UNCERTAIN' || error.code === 'DOCUMENT_CLEANUP_FAILED') setSubmissionUncertain(true);
      setFlowError(error.message);
      return null;
    } finally {
      endSubmitting();
    }
  }, [submissionUncertain, beginSubmitting, correctionMode, correctionLoadFailed, endSubmitting, formData, isPreparingCorrection, navigate, refreshProfile, demo, stepValidity.review,remoteDraft,queueDraftSave]);

  const contextValue = useMemo(() => ({
    currentStep,
    demo, demoCompleted, restartDemo,
    cardIndex, setCardIndex, resumeSaved, saveProgress, draftPhase, retryRegistrationDraft,
    currentStepConfig,
    formData,
    stepValidity,
    isSubmitting, submissionUncertain,
    direction,
    confirmationRequired,
    flowError,
    correctionMode,
    correctionLoadFailed,
    correctionAccessDenied,
    retryCorrection,
    isPreparingCorrection,
    isFirstStep,
    isLastStep,
    isCurrentStepValid,
    progressPercent,
    steps: ONBOARDING_STEPS,
    user,
    profile,
    updateFormData,
    setStepValid,
    goNext,
    goPrev,
    goToStep, reviewEdit, finishReviewEdit,
    createAdminAccount,
    signInWithGoogle: () => signInWithProvider('google'),
    signInWithApple: () => signInWithProvider('apple'),
    submitOnboarding,
  }), [
    confirmationRequired,
    correctionMode,
    correctionLoadFailed,
    correctionAccessDenied,
    retryCorrection,
    createAdminAccount,
    currentStep,
    demo, demoCompleted, restartDemo,
    cardIndex, setCardIndex, resumeSaved, saveProgress, draftPhase, retryRegistrationDraft,
    currentStepConfig,
    direction,
    flowError,
    formData,
    goNext,
    goPrev,
    goToStep, reviewEdit, finishReviewEdit,
    isCurrentStepValid,
    isFirstStep,
    isLastStep,
    isSubmitting, submissionUncertain,
    isPreparingCorrection,
    profile,
    progressPercent,
    signInWithProvider,
    stepValidity,
    submitOnboarding,
    updateFormData,
    setStepValid,
    user,
  ]);

  return <OnboardingContext.Provider value={contextValue}>{children}</OnboardingContext.Provider>;
};

export default OnboardingProvider;
