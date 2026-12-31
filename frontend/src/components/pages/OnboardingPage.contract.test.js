import fs from 'fs';
import { APP_ROUTE_METADATA } from '../../app/appRouteMetadata';
import { shouldHideShellChrome } from '../../app/shellVisibility';

const read = (path) => fs.readFileSync(path, 'utf8');

const ONBOARDING_SURFACE_FILES = [
  'src/components/pages/OnboardingPage.jsx',
  'src/components/onboarding/OnboardingWizard.jsx',
  'src/components/onboarding/OrganizationTypeStep.jsx',
  'src/components/onboarding/AdminAccountStep.jsx',
  'src/components/onboarding/OrganizationDetailsStep.jsx',
  'src/components/onboarding/VerificationStep.jsx',
];

describe('Onboarding Page 21 receiver contract', () => {
  it('keeps the four-step registration flow in the public shell and visual hardgate', () => {
    const gate = read('docs/planning/PAGE_REVAMP_GATE.md');
    const routes = read('src/config/routes.jsx');
    const protectedRoute = read('src/components/common/ProtectedRoute.jsx');
    const hardgate = read('scripts/check-ui-surface-hardgate.js');

    expect(gate).toContain('### Page 21 Admission - Onboarding');
    expect(gate).toContain('Onboarding receiver admission on 2026-07-12');
    expect(APP_ROUTE_METADATA.find((route) => route.path === '/onboarding')).toEqual({ id: 'onboarding', path: '/onboarding', public: true });
    expect(APP_ROUTE_METADATA.find((route) => route.path === '/onboarding-success')).toEqual({ id: 'onboardingSuccess', path: '/onboarding-success', public: true });
    expect(shouldHideShellChrome('/onboarding')).toBe(true);
    expect(routes).toContain("'/onboarding': {");
    expect(routes).toContain('public: true');
    expect(protectedRoute).toContain('return <Navigate to="/onboarding" replace />;');

    ONBOARDING_SURFACE_FILES.forEach((file) => expect(hardgate).toContain(file));
    expect(hardgate).not.toContain('src/components/onboarding/InitialSetupStep.jsx');
  });

  it('mounts the real wizard and removes the old skip and setup step paths', () => {
    const page = read('src/components/pages/OnboardingPage.jsx');
    const context = read('src/contexts/OnboardingContext.jsx');
    const wizard = read('src/components/onboarding/OnboardingWizard.jsx');

    expect(page).toContain("<OnboardingProvider key={(user?.id || 'anonymous') + ':' + Boolean(isIsolatedDemo)} correctionMode={correctionRequested}>");
    expect(page).toContain('<OnboardingWizard authPending={authLoading} exitControl={exitControl} appearanceControl={appearanceControl} />');
    expect(page).toContain('authLoading && !refreshingCurrentProfile');
    expect(wizard).toContain('if (authPending || !enabled || isSubmitting || submissionUncertain) return;');
    expect(wizard).toContain('disabled={authPending || !enabled || isSubmitting || submissionUncertain}');
    expect(wizard).toContain('cards[cardIndex].ready && (!finalCard || isCurrentStepValid)');
    expect(wizard).toContain('if (!finalCard) return setCardIndex(cardIndex+1);');
    expect(page).toContain("profile?.onboarding_status === 'complete'");
    expect(read('src/contexts/auth/useAuthCapabilities.js')).toContain(
      "profile?.organization_scope?.verificationStatus === 'changes_requested'",
    );
    expect(context).toContain("{ id: 'account', title: 'Account'");
    expect(context).toContain("{ id: 'organization', title: 'Organization'");
    expect(context).toContain("{ id: 'essentials', title: 'Essentials'");
    expect(context).toContain("{ id: 'review', title: 'Review'");
    expect(context).toContain('if (currentStep === 0) setCurrentStep(1);');
    expect(context).toContain("const persisted = { ...formData, adminPassword: '', documents: [], termsAccepted: false };");
    expect(context).not.toContain('skipOnboarding');
    expect(wizard).not.toContain('InitialSetupStep');
    expect(wizard).not.toContain('Skip');
    expect(read('src/components/onboarding/AdminAccountStep.jsx')).toContain('if (canContinue) createAdminAccount();');
    expect(wizard).toContain('if (isLastStep) return submitOnboarding();');
  });

  it('uses canonical Auth, private Storage, and atomic provisioning receivers only', () => {
    const gate = read('docs/planning/PAGE_REVAMP_GATE.md');
    const service = read('src/services/onboardingService.js');
    const organizationStep = read('src/components/onboarding/OrganizationTypeStep.jsx');

    expect(gate).toContain('Canonical provisioning receiver: admitted.');
    expect(gate).toContain('Existing-facility ownership: support/admin review only.');
    expect(service).toContain('supabase.auth.signUp({');
    expect(service).toContain('data: { full_name: fullName }');
    expect(service).not.toContain('data: { role:');
    expect(service).toContain("supabase.functions.invoke('search-onboarding-facilities'");
    expect(service).toContain("supabase.rpc('get_console_identity_projection')");
    expect(service).toContain("supabase.rpc('provision_console_organization'");
    expect(service).toContain('data?.provisioningVerified !== true');
    expect(service).toContain("return `onboarding/${userId}/${randomId}.${extension}`;");
    expect(service).toContain('const MAX_DOCUMENTS = 3;');
    expect(service).toContain('await removeUploadedDocuments');
    expect(service).not.toContain(".from('hospitals')");
    expect(service).not.toContain(".from('profiles')");
    expect(service).not.toContain('.insert(');

    expect(organizationStep).toContain('Boolean(formData.existingFacilityId)');
    expect(organizationStep).toContain('facility.claimable === true');
    expect(organizationStep).toContain('exact.filter(facility => facility.claimable !== true)');
    expect(organizationStep).toContain('already claimed.');
    expect(organizationStep).toContain('disabled={readOnly || selected}');
    expect(organizationStep).toContain('!blockedName');

    const facilitySearchEdge = read('supabase/functions/search-onboarding-facilities/index.ts');
    expect(facilitySearchEdge).toContain("action: 'directory_search'");
    expect(facilitySearchEdge).toContain("/functions/v1/discover-hospitals");
    expect(facilitySearchEdge).toContain("searchCatalog()");
    expect(facilitySearchEdge).not.toContain(".from('hospitals').insert");
  });

  it('provides structural loading and immediate submit feedback on calm geometry', () => {
    const page = read('src/components/pages/OnboardingPage.jsx');
    const wizard = read('src/components/onboarding/OnboardingWizard.jsx');

    expect(page).toContain('const OnboardingLoadingState = ({ exitControl, appearanceControl, isIsolatedDemo, signOutError }) => (');
    expect(page).toContain('aria-label="Preparing registration"');
    expect(page).toContain('animate-pulse');
    expect(page).toContain('aria-busy={leaving}');
    expect(page).toContain('<ThemeToggle size="lg" variant="canvas" />');
    expect(page).not.toContain('{user.email}');
    expect(page).not.toContain('className="entry-top"');
    expect(page).toContain('aria-label="Exit setup"');
    expect(page).toContain('if (!hostedDemoEnabled) navigate');
    expect(page).toContain('Sign out and leave setup?');
    expect(wizard).toContain('aria-busy={isSubmitting}');
    expect(wizard).toContain("data-state={isSubmitting ? 'pending' : authPending || !enabled || submissionUncertain ? 'unavailable' : 'ready'}");
    expect(wizard).toContain("isSubmit ? 'Submitting' : 'Please wait'");
    expect(wizard).toContain('<EntrySetupChrome');
    expect(read('src/components/entry/AtlasEntry.jsx')).toContain('data-onboarding-navigation');
    expect(read('src/components/entry/atlasEntry.css')).toContain('grid-template-columns: 44px minmax(0,1fr) 44px');
    expect(wizard).toContain('aria-label="Back"');

    for (const token of ['rounded-inner', 'rounded-button', 'rounded-pill']) {
      expect(`${page}\n${wizard}`).toContain(token);
    }
    expect(page).not.toContain('usePageHeader');
    expect(page).not.toContain('usePageShell');
    expect(page).not.toContain('ContextPanel');
  });
});
