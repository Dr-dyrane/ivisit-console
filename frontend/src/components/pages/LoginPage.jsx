import React, { useRef, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { AtlasEntry, EntryHero } from '../entry/AtlasEntry';
import { Link } from 'react-router-dom';
import ThemeToggle from '../ui/theme-toggle';
import {
  EmailLoginStep,
  PasswordLoginStep,
  SecurityLoginStep,
} from './login/LoginSteps';
import { useLoginController } from './login/useLoginController';
import { LoginIviHelp } from './login/LoginIviHelp';

const stepMotion = {
  enter: (direction) => ({ x: direction > 0 ? 16 : -16, opacity: 0 }),
  center: { x: 0, opacity: 1 },
  exit: (direction) => ({ x: direction < 0 ? 16 : -16, opacity: 0 }),
};

export const LoginPage = () => {
  const controller = useLoginController();

  const reduced = useReducedMotion();
  const welcome = controller.activeStep === 'email';
  const [helpOpen, setHelpOpen] = useState(false);
  const helpTrigger = useRef(null);
  const closeHelp = () => { setHelpOpen(false); requestAnimationFrame(() => helpTrigger.current?.focus({preventScroll:true})); };

  return (
    <AtlasEntry className="overflow-y-auto">
      <main className="entry-grid" hidden={helpOpen} style={helpOpen ? {display:"none"} : undefined} aria-label="Care team console">
        <EntryHero>
          <h1>{welcome ? 'Welcome back.' : controller.stepTitle}</h1>
          {welcome && <span id="entry-email-hint" className="sr-only">{controller.stepDescription}</span>}
          <p>{welcome ? 'I’m Ivi.' : controller.stepDescription}</p>
        </EntryHero>
        <section data-login-steps aria-label="Care team access">
          <div className="entry-task entry-login-task">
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
          <div className="entry-login-secondary">
            {welcome && (
              <div className="entry-login-centered">
                <p className="text-center text-sm text-muted-foreground">New to iVisit?</p>
                <ThemeToggle size="lg" variant="canvas" />
              </div>
            )}
            {welcome && (
              <Link to="/onboarding" className="entry-login-centered min-h-11 text-center text-sm font-semibold">
                <span>Register your organization</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            )}
            {(!welcome || controller.error) && <div className="entry-login-centered">
              <button type="button" ref={helpTrigger} onClick={() => setHelpOpen(true)} className="min-h-11 flex items-center justify-center text-sm font-medium text-muted-foreground">Ask Ivi</button>
              {!welcome && <ThemeToggle size="lg" variant="canvas" />}
            </div>}
          </div>
        </section>
      </main>
      {helpOpen && <LoginIviHelp step={controller.activeStep} onClose={closeHelp} />}
    </AtlasEntry>
  );
};

export default LoginPage;
