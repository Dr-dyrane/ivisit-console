'use client';

import { EntryAuthDivider, EntryProviders } from '../entry/AtlasEntry';
import React, { useEffect, useRef, useState } from 'react';
import { ArrowRight, CheckCircle2, Eye, EyeOff, Lock, Mail, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useOnboarding } from '../../contexts/OnboardingContext';
import { EntryActionRail, PrimaryButton } from '../pages/login/LoginPrimitives';
import {nativeSceneArrival,runNativeArrival} from '../mobile/nativeInteractionMotion';

const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const AdminAccountStep = ({ authPending = false, accountQuestion = 0, setAccountQuestion = () => {} }) => {
  const {
    formData,
    updateFormData,
    setStepValid,
    confirmationRequired,
    signInWithGoogle,
    signInWithApple,
    createAdminAccount,
    isSubmitting,
    isCurrentStepValid,
  } = useOnboarding();
  const [showPassword, setShowPassword] = useState(false);
  const fieldsRef = useRef([]);
  const questionsRef = useRef([]);
  const previousQuestion = useRef(accountQuestion);
  useEffect(() => {
    if (previousQuestion.current !== accountQuestion) {
      const direction = accountQuestion > previousQuestion.current ? 1 : -1;
      previousQuestion.current = accountQuestion;
      setShowPassword(false);
      fieldsRef.current[accountQuestion]?.focus({ preventScroll: true });
      return runNativeArrival(questionsRef.current[accountQuestion],nativeSceneArrival(direction*18));
    }
  }, [accountQuestion]);

  const questionValid = [
    formData.adminFullName.trim().length >= 2,
    emailPattern.test(formData.adminEmail.trim()),
    formData.adminPassword.length >= 8,
  ];
  const isValid = questionValid.every(Boolean);

  useEffect(() => {
    setStepValid('account', isValid);
  }, [isValid, setStepValid]);

  if (confirmationRequired) {
    return (
      <div className="py-4 text-center" role="status">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-icon bg-emerald-500/10 text-emerald-700 dark:text-emerald-200">
          <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
        </span>
        <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
          Confirm {formData.adminEmail}, then return here to continue.
        </p>
        <Link to="/login" className="mt-6 inline-flex h-11 items-center justify-center rounded-button px-5 text-sm font-semibold hover:bg-foreground/[0.055]">
          Go to sign in
        </Link>
      </div>
    );
  }

  const finalQuestion = accountQuestion === 2;
  const canContinue = !authPending && !isSubmitting && questionValid[accountQuestion]
    && (!finalQuestion || (isCurrentStepValid && isValid));
  const submitAccount = (event) => {
    event.preventDefault();
    if (!canContinue) return;
    if (!finalQuestion) { setAccountQuestion(accountQuestion + 1); return; }
    if (canContinue) createAdminAccount();
  };

  return (
    <>
      <form className="space-y-4" noValidate onSubmit={submitAccount}>
      <div ref={node=>{questionsRef.current[0]=node;}} data-native-account-question={0} hidden={accountQuestion !== 0}>
        <label htmlFor="admin-full-name" className="sr-only">Full name</label>
        <span className="relative block rounded-inner bg-foreground/[0.045] transition-colors focus-within:bg-foreground/[0.07] dark:bg-white/[0.06] dark:focus-within:bg-white/[0.09]">
          <UserRound className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            id="admin-full-name"
            name="name"
            ref={(node) => { fieldsRef.current[0] = node; }}
            type="text"
            autoComplete="name"
            placeholder="Full name"
            value={formData.adminFullName}
            onChange={(event) => updateFormData({ adminFullName: event.target.value })}
            className="h-14 w-full bg-transparent pl-12 pr-4 text-base placeholder:text-muted-foreground/60"
            disabled={isSubmitting}
          />
        </span>
      </div>

      <div ref={node=>{questionsRef.current[1]=node;}} data-native-account-question={1} hidden={accountQuestion !== 1}>
        <label htmlFor="admin-work-email" className="sr-only">Work email</label>
        <span className="relative block rounded-inner bg-foreground/[0.045] transition-colors focus-within:bg-foreground/[0.07] dark:bg-white/[0.06] dark:focus-within:bg-white/[0.09]">
          <Mail className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            id="admin-work-email"
            name="email"
            ref={(node) => { fieldsRef.current[1] = node; }}
            type="email"
            autoComplete="email"
            placeholder="name@organization.com"
            value={formData.adminEmail}
            onChange={(event) => updateFormData({ adminEmail: event.target.value })}
            className="h-14 w-full bg-transparent pl-12 pr-4 text-base placeholder:text-muted-foreground/60"
            disabled={isSubmitting}
          />
        </span>
      </div>

      <div ref={node=>{questionsRef.current[2]=node;}} data-native-account-question={2} hidden={accountQuestion !== 2}>
        <label htmlFor="admin-password" className="sr-only">Password (at least 8 characters)</label>
        <span className="relative block rounded-inner bg-foreground/[0.045] transition-colors focus-within:bg-foreground/[0.07] dark:bg-white/[0.06] dark:focus-within:bg-white/[0.09]">
          <Lock className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            id="admin-password"
            name="password"
            ref={(node) => { fieldsRef.current[2] = node; }}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={formData.adminPassword}
            onChange={(event) => updateFormData({ adminPassword: event.target.value })}
            placeholder="Password (8+ characters)"
            className="h-14 w-full bg-transparent pl-12 pr-12 text-base placeholder:text-muted-foreground/60"
            disabled={isSubmitting}
          />
          <button
            type="button"
            onClick={() => setShowPassword((visible) => !visible)}
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            className="absolute right-3 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-button text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground"
          >
            {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </span>
      </div>

        <EntryActionRail onBack={accountQuestion > 0 ? () => setAccountQuestion(accountQuestion - 1) : undefined} backDisabled={isSubmitting || authPending}>
          <PrimaryButton loading={isSubmitting} disabled={!canContinue}>
            {finalQuestion ? 'Create account' : 'Continue'} <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </PrimaryButton>
        </EntryActionRail>
      </form>
      <EntryAuthDivider />
      <EntryProviders onGoogle={signInWithGoogle} onApple={signInWithApple} busy={isSubmitting || authPending} />
    </>
  );
};

export default AdminAccountStep;
