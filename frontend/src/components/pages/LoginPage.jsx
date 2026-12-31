import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, CircleHelp } from 'lucide-react';
import { AtlasEntry, EntryHero } from '../entry/AtlasEntry';
import { Link } from 'react-router-dom';
import ThemeToggle from '../ui/theme-toggle';
import {
  EmailLoginStep,
  PasswordLoginStep,
  SecurityLoginStep,
} from './login/LoginSteps';
import { useLoginController } from './login/useLoginController';

const stepMotion = {
  enter: (direction) => ({ x: direction > 0 ? 16 : -16, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction) => ({ x: direction < 0 ? 16 : -16, opacity: 0 }),
};

export const LoginPage = () => {
  const controller = useLoginController();

  const reduced = useReducedMotion();
  const welcome = controller.activeStep === 'email';

  return (
    <AtlasEntry className="overflow-y-auto">
      <header className="entry-top">
        <Link to="/login" className="flex min-h-11 items-center gap-2 text-sm font-semibold" aria-label="iVisit Console sign in">
          <img src="/logo.png" alt="" className="h-7 w-7 rounded-icon object-contain" />
          <span>iVisit Console</span>
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle size="xs" />
          <a href="https://www.ivisit.ng/support" target="_blank" rel="noopener noreferrer"
            className="surface-card flex size-11 items-center justify-center rounded-pill" aria-label="Trouble signing in? Contact support">
            <CircleHelp size={20} aria-hidden="true" />
          </a>
        </div>
      </header>
      <main className="entry-grid" aria-label="Care team console">
        <EntryHero>
          <h1>{welcome ? 'Welcome back.' : controller.stepTitle}</h1>
          {welcome && <span id="entry-email-hint" className="sr-only">{controller.stepDescription}</span>}
          <p>{welcome ? 'I’m Ivi.' : controller.stepDescription}</p>
        </EntryHero>
        <section data-login-steps aria-label="Care team access">
          <div className="entry-task surface-group rounded-card">
            <AnimatePresence mode="wait" custom={controller.direction} initial={false}>
              <motion.div
                key={controller.activeStep}
                custom={controller.direction}
                variants={stepMotion}
                initial="enter"
                animate="center"
                exit="exit"
                transition={{ duration: reduced ? 0 : 0.2, ease: [0.16, 1, 0.3, 1] }}
              >
                {controller.activeStep === 'email' && (
                  <EmailLoginStep
                    email={controller.email}
                    error={controller.error}
                    isLoading={controller.isLoading}
                    onEmailChange={controller.setEmail}
                    onGoogleSignIn={controller.handleGoogleSignIn}
                    onAppleSignIn={controller.handleAppleSignIn}
                    onSubmit={controller.handleEmailSubmit}
                  />
                )}

                {controller.activeStep === 'password' && (
                  <PasswordLoginStep
                    error={controller.error}
                    isLoading={controller.isLoading}
                    onBack={() => controller.moveTo('email', -1)}
                    onForgotPassword={controller.handleForgotPassword}
                    onPasswordChange={controller.setPassword}
                    onSetupLink={controller.handleSetupLink}
                    onVerificationLink={controller.handleVerificationLink}
                    verificationRequested={controller.verificationRequested}
                    onSubmit={controller.handlePasswordSubmit}
                    onTogglePassword={() => controller.setShowPassword((visible) => !visible)}
                    password={controller.password}
                    setupLinkSent={controller.setupLinkSent}
                    showPassword={controller.showPassword}
                  />
                )}

                {controller.activeStep === '2fa' && (
                  <SecurityLoginStep
                    assuranceLookupFailed={controller.assuranceLookupFailed}
                    assuranceStatus={controller.assuranceStatus}
                    challengeFailed={controller.challengeFailed}
                    isLoading={controller.isLoading}
                    mfaChallenge={controller.mfaChallenge}
                    mfaCode={controller.mfaCode}
                    onCodeChange={controller.setMfaCode}
                    onRetryAssurance={controller.handleRetryAssurance}
                    onRetryChallenge={controller.handleRetryChallenge}
                    onSubmit={controller.handle2FASubmit}
                    onUseAnotherAccount={controller.handleUseAnotherAccount}
                    securityError={controller.securityError}
                    securityPending={controller.securityPending}
                  />
                )}
              </motion.div>
            </AnimatePresence>
          </div>
          {welcome && <div className="entry-register text-center text-sm">
            <p className="text-muted-foreground">New to iVisit?</p>
            <Link to="/onboarding" className="inline-flex min-h-11 items-center gap-2 font-semibold">
              Register your organization <ArrowRight size={16} aria-hidden="true" />
            </Link>
          </div>}
        </section>
      </main>
    </AtlasEntry>
  );
};

export default LoginPage;
