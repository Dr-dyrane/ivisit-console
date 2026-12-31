'use client';

import React, { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowLeft, ArrowRight, Check, CheckCircle2, Loader2, Pause } from 'lucide-react';
import { ActionTooltip } from '../ui/ActionTooltip';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { AdminAccountStep } from './AdminAccountStep';
import { OrganizationTypeStep } from './OrganizationTypeStep';
import { OrganizationDetailsStep } from './OrganizationDetailsStep';
import { VerificationStep } from './VerificationStep';
import {OnboardingIviHelp} from './OnboardingIviHelp';
import {EntryHero, EntrySetupChrome} from '../entry/AtlasEntry';
import {useIviPromptVoice} from '../entry/useIviPromptVoice';
import { onboardingCards } from './onboardingCards';
import {OnboardingGuideTrigger,OnboardingGuidePlayer} from './OnboardingGuide';
import {publicOnboardingChapter} from './publicOnboardingMedia';
import {nativeEntryVariants} from '../mobile/nativeInteractionMotion';

const StepContent = ({ card, onContinue, authPending, accountQuestion, setAccountQuestion }) => {
  const { currentStepConfig, direction } = useOnboarding();
  const reduced = useReducedMotion();
  const components = {
    account: AdminAccountStep,
    organization: OrganizationTypeStep,
    essentials: OrganizationDetailsStep,
    review: VerificationStep,
  };
  const ActiveStep = components[currentStepConfig.id];

  return (
    <AnimatePresence mode="wait" initial={false} custom={direction}>
      <motion.div
        key={currentStepConfig.id + ":" + card.id}
        custom={direction}
        variants={nativeEntryVariants(reduced)}
        initial="enter"
        animate="center"
        exit="exit"
      >
        <ActiveStep card={card.id} onContinue={onContinue} authPending={authPending} accountQuestion={accountQuestion} setAccountQuestion={setAccountQuestion} />
      </motion.div>
    </AnimatePresence>
  );
};

const Navigation = ({ forward = false, authPending, cards, cardIndex, completedCards, totalCards, journeyProgress, exitControl, accountQuestion, setAccountQuestion }) => {
  const {
    currentStep,
    currentStepConfig,
    setCardIndex, formData, steps, confirmationRequired,
    isCurrentStepValid,
    isLastStep,
    isSubmitting, submissionUncertain,
    goPrev,
    submitOnboarding,
    goNext, reviewEdit, finishReviewEdit,
    user,
    correctionMode,
  } = useOnboarding();
  const reduced = useReducedMotion();
  const minimumStep = correctionMode ? 3 : user ? 1 : 0;
  const canGoBack = cardIndex > 0 || currentStep > minimumStep;
  const finalCard = cardIndex === cards.length - 1;
  const enabled = cards[cardIndex].ready && (!finalCard || isCurrentStepValid);
  const isSubmit = isLastStep && finalCard;
  const isAccount = currentStepConfig.id === 'account';
  const handleBack = () => {
    if (!canGoBack || isSubmitting || submissionUncertain) return;
    if(cardIndex>0){setCardIndex(cardIndex-1);return;}
    goPrev();
    setCardIndex(Math.max(0,onboardingCards(steps[currentStep-1]?.id,formData,correctionMode).length-1),-1);
  };

  const handleContinue = () => {
    if (authPending || !enabled || isSubmitting || submissionUncertain) return;
    if (reviewEdit && finishReviewEdit?.()) return;
    if (!finalCard) return setCardIndex(cardIndex+1);
    if (isLastStep) return submitOnboarding();
    return goNext();
  };

  if (confirmationRequired && currentStepConfig.id === "account") return forward ? null : <EntrySetupChrome exit={exitControl} />;
  const actionLabel = reviewEdit ? 'Done' : isSubmit ? (correctionMode ? 'Submit changes' : 'Submit registration') : 'Continue';
  if (forward) return isAccount ? null : (
    <div className="onboarding-action-rail">
      {canGoBack && (
        <ActionTooltip label="Back"><button type="button" onClick={handleBack} disabled={isSubmitting || submissionUncertain} aria-label="Back"
          className="entry-setup-control onboarding-back disabled:opacity-30">
          <ArrowLeft className="h-5 w-5" aria-hidden="true" />
        </button></ActionTooltip>
      )}
      <button type="button" onClick={handleContinue} disabled={authPending || !enabled || isSubmitting || submissionUncertain}
        aria-label={isSubmitting ? (isSubmit ? 'Submitting' : 'Please wait') : actionLabel} aria-busy={isSubmitting}
        data-state={isSubmitting ? 'pending' : authPending || !enabled || submissionUncertain ? 'unavailable' : 'ready'}
        className="onboarding-forward flex min-h-12 w-full gap-3 px-4 py-2 text-sm font-semibold items-center justify-center rounded-button bg-foreground text-background workflow-primary-falloff hover:bg-foreground/90 disabled:cursor-not-allowed disabled:opacity-35">
        {isSubmitting ? (isSubmit ? 'Submitting' : 'Please wait') : actionLabel}
        {isSubmitting ? <Loader2 className="h-5 w-5 motion-safe:animate-spin" aria-hidden="true" /> : isSubmit || reviewEdit ? <Check className="h-5 w-5" aria-hidden="true" /> : <ArrowRight className="h-5 w-5" aria-hidden="true" />}
      </button>
    </div>
  );
  // Account creation is sign-up, not an organization onboarding chapter.
  // Show independent local progress for each journey; corrections retain their own count.
  const documentStep = ["evidence-intro", "evidence", "consent"].indexOf(cards[cardIndex].id);
  const caption = isAccount ? `Step ${accountQuestion + 1} of 3` : correctionMode
      ? `Step ${completedCards + 1} of ${totalCards}`
      : documentStep >= 0 ? `Step ${documentStep + 1} of 3` : isLastStep ? 'Final step' : `Step ${currentStep} of ${steps.length - 1}`;
  const chapterTitle = isAccount ? "Create account" : documentStep >= 0 ? "Documents" : currentStepConfig.title;
  const visibleProgress = isAccount ? Math.round(accountQuestion * 100 / 3) : journeyProgress;
  return (
    <EntrySetupChrome exit={exitControl} title={chapterTitle} caption={caption}>
      <div role="progressbar" aria-label={isAccount ? "Account progress" : "Registration progress"} aria-valuemin={0} aria-valuemax={100} aria-valuenow={visibleProgress} className="entry-track">
        <motion.div className="h-full rounded-pill entry-progress-fill" initial={false} animate={{ width: `${visibleProgress}%` }} transition={{ duration: reduced ? 0 : 0.25 }} />
      </div>
    </EntrySetupChrome>
  );
};

export const OnboardingWizard = ({ authPending = false, exitControl = null, appearanceControl = null }) => {
  const {
    correctionMode,
    demo,
    currentStep,
    currentStepConfig,
    formData, cardIndex, setCardIndex, resumeSaved, saveProgress, draftPhase, retryRegistrationDraft, user, profile,
    flowError, submissionUncertain, confirmationRequired,
    isPreparingCorrection,
    correctionLoadFailed,
    correctionAccessDenied,
    retryCorrection,
    steps, demoCompleted, restartDemo, goNext, reviewEdit, finishReviewEdit, isSubmitting, isCurrentStepValid,
  } = useOnboarding();

  const cards=onboardingCards(currentStepConfig.id,formData,correctionMode);
  const activeIndex=Math.min(Math.max(0,cardIndex),cards.length-1);
  const card=cards[activeIndex];
  const headingRef = useRef(null);
  const [accountQuestion, setAccountQuestion] = useState(0);
  const accountHeading = confirmationRequired ? 'Check your email.' : [
    "Let’s get to know you.",
    "What’s your work email?",
    "Choose a password.",
  ][accountQuestion];
  const accountSubtitle = confirmationRequired ? '' : [
    'What should I call you?',
    formData.adminFullName?.trim().split(/\s+/)[0] || '',
    formData.adminEmail?.trim() || '',
  ][accountQuestion];
  const accountGuideNeeded = card.id !== 'account' || Boolean(flowError);
  const [paused,setPaused] = useState(false);
  const reduceMotion = useReducedMotion();
  const [helpOpen,setHelpOpen]=useState(false);
  const helpTrigger=useRef(null);
  const [openGuideKey,setOpenGuideKey]=useState(null);
  const guideTrigger=useRef(null);
  const guideMedia=accountGuideNeeded ? publicOnboardingChapter({cardId:card.id,user,profile,correctionMode,confirmationRequired,reviewEdit,busy:authPending||isSubmitting||submissionUncertain}) : null;
  const guideKey=guideMedia?JSON.stringify([guideMedia.id,user?.id||null,guideMedia.src]):null;
  const watchingGuide=Boolean(guideKey&&openGuideKey===guideKey&&!helpOpen);
  useEffect(()=>{setOpenGuideKey(null);},[guideKey]);
  const closeGuide=()=>{setOpenGuideKey(null);requestAnimationFrame(()=>guideTrigger.current?.focus({preventScroll:true}));};
  const pauseHeadingRef = useRef(null);
  const hadPaused=useRef(false);
  useEffect(()=>{if(paused){hadPaused.current=true;pauseHeadingRef.current?.focus();}else if(hadPaused.current){headingRef.current?.focus({preventScroll:true});hadPaused.current=false;}},[paused]);
  const activeKey=currentStep+':'+card.id;
  const journeySteps = correctionMode ? steps.slice(3) : steps.slice(1);
  const totalCards = journeySteps.reduce((count, step) => count + onboardingCards(step.id, formData, correctionMode).length, 0);
  const completedCards = journeySteps.slice(0, correctionMode ? 0 : Math.max(0, currentStep - 1)).reduce((count, step) => count + onboardingCards(step.id, formData, correctionMode).length, 0) + activeIndex;
  const journeyProgress = Math.round((completedCards / Math.max(1, totalCards)) * 100);
  const lastStep = useRef(activeKey);
  useEffect(() => {
    if (lastStep.current !== activeKey) {
      lastStep.current = activeKey;
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView?.({ block: 'nearest', behavior: 'instant' });
    }
  }, [activeKey]);
  useEffect(()=>{if(activeIndex!==cardIndex)setCardIndex(activeIndex);},[activeIndex,cardIndex,setCardIndex]);

  // Read only the approved visible question, never the dynamic subtitle
  // (which can contain a name, email, organization, or other private values).
  const prompt=card.id==='account'?(confirmationRequired?null:accountQuestion===0?"Hi, I’m Ivi. What’s your name?":accountQuestion===1?accountHeading:null):card.title;
  const promptVoice=useIviPromptVoice({scope:JSON.stringify([user?.id,profile?.role,profile?.organization_id,Boolean(demo),Boolean(correctionMode)]),autoEntry:!user&&card.id==='account'&&accountQuestion===0,promptKey:activeKey+':'+(card.id==='account'?accountQuestion:''),prompt,
    blocked:watchingGuide||helpOpen||paused||authPending||isSubmitting||submissionUncertain||confirmationRequired||isPreparingCorrection||correctionLoadFailed||demoCompleted||draftPhase==='loading'||draftPhase==='failed'});
  const voiceLabel=promptVoice.enabled?'Turn off Ivi voice':promptVoice.message?'Try Ivi voice again':'Listen to Ivi';
  const voiceControl=(prompt||promptVoice.enabled)&&!watchingGuide&&!helpOpen&&!authPending&&!isSubmitting&&!submissionUncertain?{...promptVoice,label:voiceLabel}:null;
  const currentExitControl = typeof exitControl === "function" ? exitControl({submitting: isSubmitting,saveBeforeExit: !demo&&user&&!correctionMode&&draftPhase==='ready'?saveProgress:null}) : exitControl;
  const alternate = (content) => <>
    <EntrySetupChrome exit={currentExitControl} />
    {content}
  </>;

  if (demoCompleted) return (
    <div className="entry-pause-layout">
      <EntrySetupChrome exit={currentExitControl} />
      <section className="entry-pause-receipt mx-auto w-full max-w-[560px] px-4 text-center sm:px-7" role="status">
        <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-icon bg-emerald-500/10 text-emerald-700 dark:text-emerald-200"><CheckCircle2 className="h-7 w-7" aria-hidden="true" /></span>
        <h1 className="mt-5 console-display-heading text-foreground">Practice complete</h1>
        <p className="mt-3 text-sm leading-6 text-muted-foreground">Nothing was submitted for review.</p>
        <button type="button" onClick={restartDemo} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-button bg-foreground text-sm font-semibold text-background workflow-primary-falloff">Try again <ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
      </section>
    </div>
  );

  if (correctionLoadFailed) return alternate(
    <div className="mx-auto max-w-[560px] space-y-4 surface-card rounded-card p-4 sm:p-5" role="alert">
      <h1 className="console-display-heading text-foreground">Registration unavailable</h1>
      <p className="text-sm text-muted-foreground">{correctionAccessDenied ? 'Only the administrator who submitted the organization registration can send requested changes.' : 'Your existing registration could not be loaded. Retry before sending changes.'}</p>
      {correctionAccessDenied ? <a href="/" className="flex h-12 w-full items-center justify-center rounded-button bg-foreground text-sm font-semibold text-background">Return to Console</a> : <button type="button" onClick={retryCorrection} className="h-12 w-full rounded-button bg-foreground text-sm font-semibold text-background">Retry</button>}
    </div>
  );

  if (isPreparingCorrection) {
    return alternate(
      <div className="mx-auto flex min-h-[360px] max-w-[560px] flex-col items-center justify-center text-center" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-semibold">Preparing requested changes</h1>
        <p className="mt-2 text-sm text-muted-foreground">Loading your existing registration safely.</p>
      </div>
    );
  }

  if(draftPhase==='loading'||draftPhase==='failed') return (
    <>
    <EntrySetupChrome exit={currentExitControl} />
    <div className="mx-auto flex min-h-[360px] max-w-[560px] flex-col items-center justify-center text-center" role="status">
      {draftPhase==='loading'&&<Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-hidden="true" />}
      <h1 className="mt-4 text-xl font-semibold">{draftPhase==='loading'?'Restoring registration':'Unable to restore registration'}</h1>
      {draftPhase==='failed'&&<button type="button" onClick={retryRegistrationDraft} className="mt-4 h-11 rounded-button bg-foreground px-6 text-sm font-semibold text-background">Retry</button>}
    </div>
    </>
  );
  if(paused) return (
    <div className="entry-pause-layout">
      <EntrySetupChrome exit={currentExitControl} />
      <section className="entry-pause-receipt mx-auto w-full max-w-[560px] px-4 text-center sm:px-7">
      <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-icon bg-foreground/[0.06]">{!demo && resumeSaved ? <Check className="h-6 w-6" aria-hidden="true" /> : reduceMotion ? <Pause className="h-6 w-6" aria-hidden="true" /> : <span className="entry-pause-glyph" aria-hidden="true"><Check className="h-6 w-6 entry-pause-ack" /><Pause className="h-6 w-6 entry-pause-final" /></span>}</span>
      <h1 ref={pauseHeadingRef} tabIndex={-1} className="mt-5 console-display-heading">{!demo && resumeSaved ? 'Progress saved' : 'Registration paused'}</h1>
      <p className="mt-3 text-sm leading-6 text-muted-foreground">{!demo && resumeSaved ? 'Resume on any device while signed in.' : 'Keep this page open.'}</p>
      {(demo||!resumeSaved) && formData.documents.length > 0 && <p className="mt-2 text-sm leading-6 text-muted-foreground">If you close or refresh, you'll need to add your files again.</p>}
      <button type="button" onClick={()=>setPaused(false)} className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-button bg-foreground text-sm font-semibold text-background">Resume registration <ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
      </section>
    </div>
  );

  const taskVisible = !watchingGuide;
  const showHelp = !authPending && !isSubmitting && !submissionUncertain;
  const showAppearance = taskVisible && !confirmationRequired && (showHelp || Boolean(guideMedia));
  const balancedHelp = showHelp && showAppearance && appearanceControl && !guideMedia;
  const navigation = { authPending, cards, cardIndex: activeIndex, completedCards, totalCards, journeyProgress, exitControl: currentExitControl, accountQuestion, setAccountQuestion };
  return (
    <section className="entry-journey" aria-labelledby={watchingGuide?"onboarding-guide-title":"onboarding-step-title"}>
      {taskVisible ? <Navigation {...navigation} />  : <EntrySetupChrome exit={currentExitControl} />}
      <div className={taskVisible ? 'entry-grid entry-anchored-grid' : 'entry-overlay'}>
        <div hidden={!taskVisible}>
          <EntryHero voice={voiceControl} speaking={promptVoice.speaking} reserveSubtitle={["account", "name", "contact", "location", "registration"].includes(card.id)}>
            <h1 ref={headingRef} tabIndex={-1} id="onboarding-step-title">{card.id === 'type' ? <><span className="entry-type-title-line">What type</span>{' '}<span className="entry-type-title-line">of organization?</span></> : card.id === 'account' ? accountHeading : card.title}</h1>
            {card.id === 'account' && accountSubtitle && <p>{accountSubtitle}</p>}
            {card.id === 'name' && <p>{card.detail}</p>}
            {(card.id === 'contact' || card.id === 'location' || (card.id === 'summary' && !correctionMode) || (card.id === 'registration' && formData.organizationMode !== 'existing') || card.id === 'evidence' ||
              card.id === 'evidence-intro' || card.id === 'consent') && <p>{card.detail}</p>}
          </EntryHero>
        </div>
        <div>
          <div data-onboarding-card={card.id} className={taskVisible && card.id === 'type' ? 'entry-task entry-choices' : taskVisible && ['account', 'name', 'contact', 'location', 'registration', 'summary', 'evidence', 'consent'].includes(card.id) ? 'entry-task entry-login-task' : 'entry-task surface-group rounded-card'}>
            {helpOpen && (
              <OnboardingIviHelp card={card} profile={profile} organizationType={formData.organizationType}
                organizationMode={formData.organizationMode} correctionMode={correctionMode}
                onClose={() => {
                  setHelpOpen(false);
                  requestAnimationFrame(() => helpTrigger.current?.focus({preventScroll:true}));
                }} />
            )}
            {watchingGuide && <OnboardingGuidePlayer media={guideMedia} onClose={closeGuide} />}
            <div hidden={!taskVisible}>
              {flowError && (
                <div role="alert" className="mb-5 flex items-start gap-3 rounded-inner bg-destructive/10 p-4 text-sm text-destructive">
                  <AlertCircle className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" />
                  <span>{flowError}</span>
                </div>
              )}

              {submissionUncertain && <a href="/" className="mb-4 flex h-11 items-center justify-center rounded-button surface-card text-sm font-semibold">Check registration status</a>}
              {!submissionUncertain && <StepContent card={card} authPending={authPending} accountQuestion={accountQuestion} setAccountQuestion={setAccountQuestion} onContinue={() => {
                if(authPending || isSubmitting || !isCurrentStepValid || currentStepConfig.id!=='organization' || card.id!=='name') return;
                if(reviewEdit && finishReviewEdit?.()) return;
                goNext();
              }} />}
            </div>
          </div>
          {taskVisible && <Navigation forward {...navigation} />}
          <div hidden={!taskVisible}>
            {((demo && (card.id === 'evidence-intro' || card.id === 'evidence')) || (!demo && user && currentStep>0)) && !correctionMode && !isSubmitting && !submissionUncertain && (
                <button type="button" onClick={async () => {if(demo||await saveProgress?.())setPaused(true);}}
                  className="mx-auto mt-2 flex h-11 items-center justify-center gap-2 rounded-button px-4 text-sm font-semibold text-foreground hover:bg-foreground/[0.05]">
                  Save and finish later
                </button>
              )}
            <div className={(guideMedia ? "entry-extras entry-help" : "entry-extras") + (card.id === "account" ? " entry-account-help" : "") + (balancedHelp ? " entry-login-centered" : "")}>
              {guideMedia && (
                <OnboardingGuideTrigger ref={guideTrigger} media={guideMedia} onClick={() => setOpenGuideKey(guideKey)} />
              )}
              {showHelp && (
                <button type="button" ref={helpTrigger} onClick={() => setHelpOpen(true)}
                  className="min-h-11 flex items-center justify-center gap-2 text-sm font-medium text-muted-foreground">
                  Ask Ivi
                </button>
              )}
              {showAppearance && appearanceControl}
            </div>
            {(demo||!resumeSaved) && formData.documents?.length > 0 && ['evidence', 'consent'].includes(card.id) && (
              <p className="mt-4 text-center text-xs text-muted-foreground" role="status">
                If you close or refresh, you'll need to add your files again.
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

export default OnboardingWizard;
