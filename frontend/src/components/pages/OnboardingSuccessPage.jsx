'use client';

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowRight, Building2, Check, CheckCircle2, Clock, FileCheck2, WalletCards } from 'lucide-react';
import { WorkflowGroup, WorkflowRow } from '../modals/hospital/HospitalWorkflowLayout';
import { useAuth } from '../../contexts/AuthContext';
import ThemeToggle from '../ui/theme-toggle';

const setupItems = {
  hospital: ['Bed capacity and availability', 'Service pricing', 'Ambulance fleet (if operated)'],
  clinic: ['Specialties and hours', 'Care team', 'Services'],
  ambulance_service: ['Fleet and coverage', 'Response team', 'Operating hours'],
};

export const OnboardingSuccessPage = () => {
  const location = useLocation();
  const reduced = useReducedMotion();
  const result = location.state?.result;
  const {user,profile,loading} = useAuth();
  const organization = result?.organization;
  const facility = result?.facility;
  const claim = result?.claim;
  const hasSubmissionResult = Boolean(
    !loading && user?.id && result?.authUserId === user.id
    && result?.success
    && result?.provisioningVerified === true
    && organization?.id
    && organization?.walletState === 'ready'
  );
  const nextItems = setupItems[organization?.type] || setupItems.hospital;

  return (
    <>
      <Helmet><title>Registration Submitted | iVisit Console</title></Helmet>
      <div className="min-h-[100dvh] bg-background console-entry-canvas text-foreground">
        <header className="mx-auto flex h-16 w-full max-w-4xl items-center justify-between px-5 sm:px-8">
          <span className="text-sm font-semibold">iVisit Console</span>
          <ThemeToggle size="xs" />
        </header>

        <main className="mx-auto flex w-full max-w-4xl justify-center px-5 pb-14 pt-8 sm:px-8 sm:pt-14">
          <motion.section
            initial={reduced ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="w-full max-w-[520px]"
          >
            {!hasSubmissionResult ? (
              <div className="text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-icon bg-destructive/10 text-destructive">
                  <AlertCircle className="h-6 w-6" aria-hidden="true" />
                </span>
                <h1 className="mt-5 console-display-heading text-foreground">Registration status unavailable</h1>
                <p className="mx-auto mt-2 max-w-sm text-sm leading-6 text-muted-foreground">
                  No verified provisioning result was found for this page.
                </p>
                <div className="mt-8 space-y-2">
                  {user?.id && profile?.id===user.id && profile?.onboarding_status==='complete' ? <a href="/" className="flex h-12 w-full items-center justify-center gap-2 rounded-button bg-foreground text-sm font-semibold text-background">Open Console <ArrowRight className="h-4 w-4" aria-hidden="true" /></a> : <Link to="/onboarding" className="flex h-12 w-full items-center justify-center gap-2 rounded-button bg-foreground text-sm font-semibold text-background shadow-e2 hover:bg-foreground/90">
                    Return to registration <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>}
                  <a href="mailto:support@ivisit.ng" className="flex h-11 w-full items-center justify-center rounded-button text-sm font-semibold text-muted-foreground hover:bg-foreground/[0.055] hover:text-foreground">
                    Contact support
                  </a>
                </div>
              </div>
            ) : (
              <>
                <div className="text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-icon bg-emerald-500/10 text-emerald-700 dark:text-emerald-200">
                    <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <p className="mt-5 text-xs font-semibold text-muted-foreground">Submitted for review</p>
                  <h1 className="mt-2 console-display-heading text-foreground [overflow-wrap:anywhere]">{organization.name} is ready for review</h1>
                  <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">
                    Your organization and wallet are prepared. Verification remains pending until review is complete.
                  </p>
                </div>

                <div className="mt-8 space-y-2">
                  <WorkflowGroup iconRows>
                    <WorkflowRow icon={Building2} label="Organization ID" detail={organization.display_id || organization.id} copyValue={organization.display_id || organization.id} summary/>
                    {facility?.display_id && <WorkflowRow icon={Building2} label="Facility ID" detail={facility.display_id} copyValue={facility.display_id} summary/>}
                    <WorkflowRow icon={WalletCards} label="Wallet" detail="Ready" tone="success" summary/>
                    <WorkflowRow icon={result.evidence?.count > 0 ? FileCheck2 : Clock} label="Review evidence" detail={result.evidence?.count > 0 ? `${result.evidence.count} file${result.evidence.count === 1 ? '' : 's'} submitted` : 'Not submitted'} trailingValue="Pending" summary/>
                  </WorkflowGroup>
                  {claim?.id && <div className="surface-card rounded-inner p-4">
                    <p className="text-sm font-medium">Facility ownership claim</p>
                    <p className="mt-1 text-xs text-muted-foreground">Ownership and verification remain unchanged until approval.</p>
                    <span className="mt-2 inline-block rounded-pill bg-foreground/[0.06] px-2 py-1 text-xs font-medium">{claim.status || 'Pending'}</span>
                  </div>}
                </div>

                <section className="mt-8" aria-labelledby="next-setup-title">
                  <h2 id="next-setup-title" className="text-sm font-semibold">Complete in Console</h2>
                  <div className="mt-3">
                    <WorkflowGroup>{nextItems.map((item) => <WorkflowRow key={item} label={item} summary/>)}</WorkflowGroup>
                  </div>
                </section>

                <div className="mt-8 space-y-2">
                  <a href="/" className="flex h-12 w-full items-center justify-center gap-2 rounded-button bg-foreground text-sm font-semibold text-background shadow-e2 hover:bg-foreground/90">
                    Open Console <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </a>
                  <a href="mailto:support@ivisit.ng" className="flex h-11 w-full items-center justify-center rounded-button text-sm font-semibold text-muted-foreground hover:bg-foreground/[0.055] hover:text-foreground">
                    Contact support
                  </a>
                </div>
              </>
            )}
          </motion.section>
        </main>
      </div>
    </>
  );
};

export default OnboardingSuccessPage;
