'use client';

import React, { useEffect, useRef } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowLeft, ArrowRight, Loader2 } from 'lucide-react';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { AdminAccountStep } from './AdminAccountStep';
import { OrganizationTypeStep } from './OrganizationTypeStep';
import { OrganizationDetailsStep } from './OrganizationDetailsStep';
import { VerificationStep } from './VerificationStep';
import { onboardingCards } from './onboardingCards';

const StepContent = ({ card }) => {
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
        initial={{ opacity: 0, x: reduced ? 0 : direction >= 0 ? 18 : -18 }}
        animate={{ opacity: 1, x: 0 }}
        exit={{ opacity: 0, x: reduced ? 0 : direction >= 0 ? -18 : 18 }}
        transition={{ duration: reduced ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
      >
        <ActiveStep card={card.id} />
      </motion.div>
    </AnimatePresence>
  );
};

const Navigation = ({ authPending, cards, cardIndex }) => {
  const {
    currentStep,
    currentStepConfig,
    setCardIndex, formData, steps, confirmationRequired,
    isCurrentStepValid,
    isLastStep,
    isSubmitting,
    goPrev,
    createAdminAccount,
    submitOnboarding,
    goNext,
    user,
    correctionMode,
  } = useOnboarding();
  const minimumStep = correctionMode ? 3 : user ? 1 : 0;
  const canGoBack = cardIndex > 0 || currentStep > minimumStep;
  const finalCard = cardIndex === cards.length - 1;
  const enabled = cards[cardIndex].ready && (!finalCard || isCurrentStepValid);
  const isSubmit = isLastStep && finalCard;
  const handleBack = () => {
    if(cardIndex>0){setCardIndex(cardIndex-1);return;}
    goPrev();
    setCardIndex(Math.max(0,onboardingCards(steps[currentStep-1]?.id,formData,correctionMode).length-1));
  };

  const handleContinue = () => {
    if (authPending || !enabled) return;
    if (!finalCard) return setCardIndex(cardIndex+1);
    if (currentStepConfig.id === 'account') return createAdminAccount();
    if (isLastStep) return submitOnboarding();
    return goNext();
  };

  if (confirmationRequired && currentStepConfig.id === "account") return null;
  return (
    <div className="mt-8 flex items-center justify-between gap-3 pt-1">
      {canGoBack ? (
        <button type="button" onClick={handleBack} disabled={isSubmitting} className="flex h-11 items-center justify-center gap-2 rounded-button px-3 text-sm font-semibold text-muted-foreground hover:bg-foreground/[0.055] hover:text-foreground disabled:opacity-45">
          <ArrowLeft className="h-4 w-4" aria-hidden="true" /> Back
        </button>
      ) : <span />}
      <button
        type="button"
        onClick={handleContinue}
        disabled={authPending || !enabled || isSubmitting}
        aria-busy={isSubmitting}
        data-state={isSubmitting ? 'pending' : !enabled ? 'unavailable' : 'ready'}
        className="flex h-12 min-w-36 items-center justify-center gap-2 rounded-button bg-foreground px-5 text-sm font-semibold text-background shadow-e2 transition-[background,transform] hover:bg-foreground/90 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-45"
      >
        {isSubmitting ? (
          <><Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> {isSubmit ? 'Submitting' : 'Please wait'}</>
        ) : (
          <>{isSubmit ? (correctionMode ? 'Submit changes' : 'Submit registration') : 'Continue'} <ArrowRight className="h-4 w-4" aria-hidden="true" /></>
        )}
      </button>
    </div>
  );
};

export const OnboardingWizard = ({ authPending = false }) => {
  const {
    correctionMode,
    currentStep,
    currentStepConfig,
    formData, cardIndex, setCardIndex, resumeSaved, user,
    flowError,
    isPreparingCorrection,
    correctionLoadFailed,
    retryCorrection,
    steps,
  } = useOnboarding();

  const cards=onboardingCards(currentStepConfig.id,formData,correctionMode);
  const activeIndex=Math.min(Math.max(0,cardIndex),cards.length-1);
  const card=cards[activeIndex];
  const headingRef = useRef(null);
  const activeKey=currentStep+':'+card.id;
  const journeySteps = correctionMode ? steps.slice(3) : steps;
  const totalCards = journeySteps.reduce((count, step) => count + onboardingCards(step.id, formData, correctionMode).length, 0);
  const completedCards = journeySteps.slice(0, correctionMode ? 0 : currentStep).reduce((count, step) => count + onboardingCards(step.id, formData, correctionMode).length, 0) + activeIndex;
  const journeyProgress = Math.round((completedCards / Math.max(1, totalCards)) * 100);
  const lastStep = useRef(activeKey);
  const reduced = useReducedMotion();
  useEffect(() => {
    if (lastStep.current !== activeKey) {
      lastStep.current = activeKey;
      headingRef.current?.focus({ preventScroll: true });
      headingRef.current?.scrollIntoView?.({ block: 'nearest' });
    }
  }, [activeKey]);
  useEffect(()=>{if(activeIndex!==cardIndex)setCardIndex(activeIndex);},[activeIndex,cardIndex,setCardIndex]);

  if (correctionLoadFailed) return (
    <div className="mx-auto max-w-[560px] space-y-4 surface-card rounded-card p-5" role="alert">
      <h1 className="console-display-heading text-foreground">Registration unavailable</h1>
      <p className="text-sm text-muted-foreground">Your existing registration could not be loaded. Retry before sending changes.</p>
      <button type="button" onClick={retryCorrection} className="h-12 w-full rounded-button bg-foreground text-sm font-semibold text-background">Retry</button>
    </div>
  );

  if (isPreparingCorrection) {
    return (
      <div className="mx-auto flex min-h-[360px] max-w-[560px] flex-col items-center justify-center text-center" role="status">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" aria-hidden="true" />
        <h1 className="mt-4 text-xl font-semibold">Preparing requested changes</h1>
        <p className="mt-2 text-sm text-muted-foreground">Loading your existing registration safely.</p>
      </div>
    );
  }

  return (
    <div className="mx-auto w-full max-w-[560px]">
      <section className="min-w-0" aria-labelledby="onboarding-step-title">
        <div className="mb-6">
          <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground">
            <span>{currentStepConfig.title}</span>
            <span>Step {completedCards + 1} of {totalCards}</span>
          </div>
          <div role="progressbar" aria-label="Registration progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={journeyProgress} className="mt-3 h-1 overflow-hidden rounded-pill bg-foreground/[0.07]">
            <motion.div className="h-full rounded-pill bg-foreground" animate={{ width: `${journeyProgress}%` }} transition={{ duration: reduced ? 0 : 0.25 }} />
          </div>
        </div>
        <div data-onboarding-card={card.id} className="surface-group rounded-card p-5 sm:p-7">
          <header className="mb-6">
            <h1 ref={headingRef} tabIndex={-1} id="onboarding-step-title" className="console-display-heading text-foreground [overflow-wrap:anywhere]">{card.title}</h1>
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{card.detail}</p>
          </header>
        {flowError && (
          <div role="alert" className="mb-5 flex items-start gap-3 rounded-inner bg-destructive/10 p-4 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 flex-none" aria-hidden="true" />
            <span>{flowError}</span>
          </div>
        )}

        <StepContent card={card} />
        <Navigation authPending={authPending} cards={cards} cardIndex={activeIndex} />
        </div>
        {user && !correctionMode && <p className="mt-4 text-center text-xs text-muted-foreground" role="status">{resumeSaved ? 'Progress saved. Return on this device while signed in. Documents must be reattached.' : 'You can return to this registration while this session is open.'}</p>}
      </section>
    </div>
  );
};

export default OnboardingWizard;
