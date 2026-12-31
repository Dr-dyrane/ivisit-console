'use client';

import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { Loader2, X } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { OnboardingProvider } from '../../contexts/OnboardingContext';
import { OnboardingWizard } from '../onboarding/OnboardingWizard';
import { AtlasEntry, EntrySetupChrome } from '../entry/AtlasEntry';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '../ui/alert-dialog';
import { hostedDemoEnabled } from '../../lib/supabase';
import ThemeToggle from '../ui/theme-toggle';
import { ActionTooltip } from '../ui/ActionTooltip';

const OnboardingLoadingState = ({ exitControl, isIsolatedDemo, signOutError }) => (
  <div className={`min-h-[100dvh] bg-background console-entry-canvas text-foreground onboarding-native-loading ${isIsolatedDemo ? "onboarding-native-setup-demo" : ""}`}>
    <EntrySetupChrome exit={exitControl} />
    {signOutError && <p role="alert" className="mb-4 text-sm text-destructive">Could not sign out. Try again.</p>}
    <main className="entry-registration">
      <div role="status" aria-label="Preparing registration" className="mx-auto w-full max-w-[560px]">
        <div className="mb-6 space-y-3">
          <span className="block h-4 w-32 animate-pulse rounded-pill bg-foreground/[0.055]" />
          <span className="block h-1 w-full animate-pulse rounded-pill bg-foreground/[0.055]" />
        </div>
        <div className="surface-group rounded-card space-y-4 p-4 sm:p-7">
          <span className="block h-9 w-4/5 animate-pulse rounded-inner bg-foreground/[0.055]" />
          <span className="block h-4 w-2/3 animate-pulse rounded-inner bg-foreground/[0.045]" />
          {[0, 1, 2].map(item => <span key={item} className="block h-16 w-full animate-pulse rounded-inner bg-foreground/[0.045]" />)}
          <span className="ml-auto block h-12 w-36 animate-pulse rounded-button bg-foreground/[0.07]" />
        </div>
      </div>
    </main>
  </div>
);

export const OnboardingPage = () => {
  const navigate = useNavigate();
  const { user, profile, assuranceState, loading: authLoading, signOut, isIsolatedDemo } = useAuth();
  const [leaving, setLeaving] = useState(false);
  const [signOutError, setSignOutError] = useState(false);
  const [exitSaveFailed, setExitSaveFailed] = useState(false);
  const correctionRequested =
    profile?.role === 'org_admin' && Boolean(profile?.organization_id)
    && profile?.organization_scope?.verificationStatus === 'changes_requested';

  useEffect(() => {
    if (
      !authLoading
      && user
      && profile?.onboarding_status === 'complete'
      && !correctionRequested
    ) {
      navigate('/', { replace: true });
    }
  }, [authLoading, correctionRequested, navigate, profile?.onboarding_status, user]);

  // Match the canonical receiver's fresh account eligibility. Complete
  // accounts already redirect above; other scoped roles should never see a
  // misleading registration form. An unavailable profile must not confer access.
  const registrationEligible = !user || (profile?.id === user.id && (
    correctionRequested || (!profile.organization_id && ['patient','viewer'].includes(profile.role)
      && ['pending','skipped'].includes(profile.onboarding_status))
  ));

  const handleSignOut = async (saveBeforeExit) => {
    if (leaving) return;
    setLeaving(true);
    setSignOutError(false);
    try {
      if (typeof saveBeforeExit === "function" && !(await saveBeforeExit())) { setExitSaveFailed(true); return; }
      await signOut();
      if (!hostedDemoEnabled) navigate('/login', { replace: true });
    } catch {
      setSignOutError(true);
    } finally {
      setLeaving(false);
    }
  };

  const appearanceControl = <ThemeToggle size="lg" variant="canvas" />;
  const exitControl = ({submitting = false, saveBeforeExit = null} = {}) => user ? (
    <AlertDialog>
      <ActionTooltip label="Exit setup" side="bottom">
      <AlertDialogTrigger asChild>
        <button
          type="button"
          disabled={leaving || submitting}
          aria-busy={leaving}
          aria-label="Exit setup"
          className="entry-setup-control disabled:opacity-45"
        >
          {leaving ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : <X className="h-5 w-5" aria-hidden="true" />}
        </button>
      </AlertDialogTrigger>
      </ActionTooltip>
      <AlertDialogContent className="w-11/12 max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>{isIsolatedDemo ? "Leave practice setup?" : exitSaveFailed ? "Latest changes not saved" : "Sign out and leave setup?"}</AlertDialogTitle>
          <AlertDialogDescription>{isIsolatedDemo ? "Your practice changes may be cleared." : exitSaveFailed ? "Your last confirmed save is still available. Stay to retry, or sign out without the latest changes." : correctionRequested ? "Signing out clears your local correction draft and attached files." : saveBeforeExit ? "Your progress will be saved before you sign out." : "Sign in again to resume saved progress."}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-11" onClick={()=>setExitSaveFailed(false)}>Stay in setup</AlertDialogCancel>
          <AlertDialogAction className="min-h-11" onClick={()=>handleSignOut(exitSaveFailed?null:saveBeforeExit)}>{isIsolatedDemo ? "Leave setup" : exitSaveFailed ? "Sign out anyway" : "Sign out"}</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  ) : submitting ? <button type="button" disabled aria-label="Exit setup" className="entry-setup-control disabled:opacity-45"><X className="h-5 w-5" aria-hidden="true" /></button> : <ActionTooltip label="Exit setup" side="bottom"><Link to="/login" aria-label="Exit setup" className="entry-setup-control">
    <X className="h-5 w-5" aria-hidden="true" />
  </Link></ActionTooltip>;

  // A background assurance refresh for the already-loaded principal must not
  // unmount the wizard: doing so loses cursor position, restarts facility
  // lookups and discards in-memory evidence files. A new/unknown principal
  // still goes through the full loading gate.
  const refreshingCurrentProfile = Boolean(user?.id && profile?.id === user.id);
  if (authLoading && !refreshingCurrentProfile) return <OnboardingLoadingState exitControl={exitControl()} {...{isIsolatedDemo, signOutError}} />;
  // A provider callback can land on this public route before MFA releases
  // the profile. Reuse the login challenge and return to this fixed path.
  if (user && !authLoading && ['mfa_required', 'error'].includes(assuranceState?.status)) {
    return <Navigate to="/login" replace state={{ from: { pathname: '/onboarding' } }} />;
  }
  if (user && profile?.onboarding_status === 'complete' && !correctionRequested) return null;

  return (
    <>
      <Helmet>
        <title>Register Your Organization | iVisit Console</title>
        <meta name="description" content="Register a healthcare organization for iVisit Console" />
      </Helmet>

      <AtlasEntry className={`overflow-y-auto onboarding-native-setup ${isIsolatedDemo ? "onboarding-native-setup-demo" : ""}`}>
        <main className="entry-registration">
          {signOutError && <p role="alert" className="mb-4 text-sm text-destructive">Could not sign out. Try again.</p>}
          {!registrationEligible ? <>
            <EntrySetupChrome exit={exitControl()} />
            <section className="mx-auto mt-4 max-w-[560px] surface-group rounded-card p-4 sm:p-7 text-center">
            <h1 className="console-display-heading text-foreground">Registration unavailable</h1>
            <p className="mt-3 text-sm text-muted-foreground">{profile?.id===user?.id ? 'This account is not eligible to register a new organization.' : 'Your account details are not available. Sign in again or try refreshing.'}</p>
            <Link to="/" className="mt-5 flex h-12 items-center justify-center rounded-button bg-foreground text-sm font-semibold text-background">Return to Console</Link>
            </section>
                </> : <OnboardingProvider key={(user?.id || 'anonymous') + ':' + Boolean(isIsolatedDemo)} correctionMode={correctionRequested}>
            <OnboardingWizard authPending={authLoading} exitControl={exitControl} appearanceControl={appearanceControl} />
          </OnboardingProvider>}
        </main>
      </AtlasEntry>
    </>
  );
};

export default OnboardingPage;
