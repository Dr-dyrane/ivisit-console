import React from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { Mail, Lock, ShieldCheck } from 'lucide-react';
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
  const reduceMotion = useReducedMotion();
  const Identity = controller.activeStep === 'email' ? Mail : controller.activeStep === 'password' ? Lock : ShieldCheck;

  return (
    <div className="min-h-[100dvh] overflow-y-auto bg-background text-foreground">
      <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5 sm:px-8">
        <Link to="/login" className="flex items-center gap-2 font-semibold" aria-label="iVisit Console sign in">
          <img src="/logo.png" alt="" className="h-7 w-7 object-contain" />
          <span>iVisit Console</span>
        </Link>
        <ThemeToggle size="xs" />
      </header>

      <main className="mx-auto flex min-h-[calc(100dvh-4rem)] w-full max-w-5xl items-start justify-center px-5 pb-10 pt-8 sm:items-center sm:px-8 sm:py-12">
        <section data-auth-workspace className="w-full max-w-[480px] min-w-0">
            <div className="mb-7 space-y-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-icon surface-card text-muted-foreground">
                <Identity className="h-6 w-6" aria-hidden="true" />
              </span>
              <p className="text-meta">Care team access</p>
              <h1 className="console-display-heading break-words">{controller.stepTitle}</h1>
              <p className="break-words text-sm text-muted-foreground">{controller.stepDescription}</p>
            </div>

            <AnimatePresence mode="wait" custom={controller.direction} initial={false}>
              <motion.div
                key={controller.activeStep}
                custom={controller.direction}
                variants={reduceMotion ? undefined : stepMotion}
                initial={reduceMotion ? false : "enter"}
                animate="center"
                exit="exit"
                transition={{ duration: reduceMotion ? 0 : 0.16, ease: [0.16, 1, 0.3, 1] }}
              >
                {controller.activeStep === 'email' && (
                  <EmailLoginStep
                    email={controller.email}
                    error={controller.error}
                    isLoading={controller.isLoading}
                    onEmailChange={controller.setEmail}
                    onGoogleSignIn={controller.handleGoogleSignIn}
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
        </section>
      </main>
    </div>
  );
};

export default LoginPage;
