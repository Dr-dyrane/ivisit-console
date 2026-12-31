'use client';

import React, { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { ArrowLeft, Loader2, LogOut } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { OnboardingProvider } from '../../contexts/OnboardingContext';
import { OnboardingWizard } from '../onboarding/OnboardingWizard';
import { AtlasEntry } from '../entry/AtlasEntry';
import ThemeToggle from '../ui/theme-toggle';

const OnboardingLoadingState = () => (
  <div className="min-h-[100dvh] bg-background console-entry-canvas text-foreground">
    <header className="mx-auto flex h-16 w-full max-w-5xl items-center justify-between px-3 sm:px-8">
      <span className="h-8 w-28 animate-pulse rounded-button bg-foreground/[0.055] dark:bg-white/[0.07]" />
      <span className="h-9 w-9 animate-pulse rounded-button bg-foreground/[0.055] dark:bg-white/[0.07]" />
    </header>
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

  const handleSignOut = async () => {
    if (leaving) return;
    setLeaving(true);
    setSignOutError(false);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch {
      setSignOutError(true);
    } finally {
      setLeaving(false);
    }
  };

  // A background assurance refresh for the already-loaded principal must not
  // unmount the wizard: doing so loses cursor position, restarts facility
  // lookups and discards in-memory evidence files. A new/unknown principal
  // still goes through the full loading gate.
  const refreshingCurrentProfile = Boolean(user?.id && profile?.id === user.id);
  if (authLoading && !refreshingCurrentProfile) return <OnboardingLoadingState />;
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

      <AtlasEntry className="overflow-y-auto">
        <header className="entry-top">
          {user ? <span className="truncate text-sm font-semibold">iVisit Console</span> : <Link to="/login" className="inline-flex min-h-11 min-w-0 items-center gap-2 text-sm font-semibold text-foreground">
            <ArrowLeft className="h-4 w-4 flex-none text-muted-foreground" aria-hidden="true" />
            <span className="truncate">iVisit Console</span>
          </Link>}
          <div className="flex items-center gap-1">
            {user ? (
              <button
                type="button"
                onClick={handleSignOut}
                disabled={leaving}
                aria-busy={leaving}
                aria-label="Sign out"
                className="flex h-11 min-w-11 items-center justify-center gap-2 rounded-button px-2 text-xs font-semibold text-muted-foreground hover:bg-foreground/[0.055] hover:text-foreground disabled:opacity-45"
              >
                {leaving ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <LogOut className="h-4 w-4" aria-hidden="true" />}
                <span className="hidden max-w-36 truncate sm:block">{user.email}</span>
              </button>
            ) : (
              <Link to="/login" className="flex h-11 items-center justify-center rounded-button px-3 text-sm font-semibold text-muted-foreground hover:bg-foreground/[0.055] hover:text-foreground">
                Sign in
              </Link>
            )}
            <ThemeToggle size="xs" />
          </div>
        </header>

        <main className="entry-registration">
          {signOutError && <p role="alert" className="mb-4 text-sm text-destructive">Could not sign out. Try again.</p>}
          {!registrationEligible ? <section className="mx-auto max-w-[560px] surface-group rounded-card p-4 sm:p-7 text-center">
            <h1 className="console-display-heading text-foreground">Registration unavailable</h1>
            <p className="mt-3 text-sm text-muted-foreground">{profile?.id===user?.id ? 'This account is not eligible to register a new organization.' : 'Your account details are not available. Sign in again or try refreshing.'}</p>
            <Link to="/" className="mt-5 flex h-12 items-center justify-center rounded-button bg-foreground text-sm font-semibold text-background">Return to Console</Link>
          </section> : <OnboardingProvider key={(user?.id || 'anonymous') + ':' + Boolean(isIsolatedDemo)} correctionMode={correctionRequested}>
            <OnboardingWizard authPending={authLoading} />
          </OnboardingProvider>}
        </main>
      </AtlasEntry>
    </>
  );
};

export default OnboardingPage;
