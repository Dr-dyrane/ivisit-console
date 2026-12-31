'use client';

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowRight, Building2, CheckCircle2, Clock, FileCheck2, WalletCards } from 'lucide-react';
import { WorkflowGroup, WorkflowRow } from '../modals/hospital/HospitalWorkflowLayout';
import { useAuth } from '../../contexts/AuthContext';
import { AtlasEntry } from '../entry/AtlasEntry';
import ThemeToggle from '../ui/theme-toggle';

const primaryClass = 'flex h-12 w-full items-center justify-center gap-2 rounded-button bg-foreground text-sm font-semibold text-background workflow-primary-falloff hover:bg-foreground/90';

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

  return (
    <>
      <Helmet><title>{hasSubmissionResult ? 'Registration Submitted' : 'Registration Status'} | iVisit Console</title></Helmet>
      <AtlasEntry className="overflow-y-auto onboarding-native-setup">
        <main className="entry-registration">
          <motion.section
            initial={reduced ? false : { opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduced ? 0 : 0.35, ease: [0.16, 1, 0.3, 1] }}
            className="entry-receipt mx-auto my-auto w-full max-w-[520px] py-6"
          >
            {!hasSubmissionResult ? (
              <div className="text-center">
                <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-icon bg-destructive/10 text-destructive">
                  <AlertCircle className="h-6 w-6" aria-hidden="true" />
                </span>
                <h1 className="mt-5 console-display-heading text-foreground">Registration status unavailable</h1>
                <div className="mt-8">
                  {user?.id && profile?.id===user.id && profile?.onboarding_status==='complete' ? <a href="/" className={primaryClass}>Open Console <ArrowRight className="h-4 w-4" aria-hidden="true" /></a> : <Link to="/onboarding" className={primaryClass}>Return to registration <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>}
                </div>
              </div>
            ) : (
              <>
                <div className="text-center" role="status">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-icon bg-emerald-500/10 text-emerald-700 dark:text-emerald-200">
                    <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
                  </span>
                  <h1 className="mt-5 console-display-heading text-foreground [overflow-wrap:anywhere]">Registration submitted</h1>
                  <p className="mt-2 text-sm leading-6 text-muted-foreground">{organization.name}</p>
                </div>

                <div className="mt-8 space-y-2">
                  <WorkflowGroup iconRows flat>
                    <WorkflowRow icon={Building2} label="Organization ID" detail={organization.display_id || organization.id} copyValue={organization.display_id || organization.id} summary/>
                    {facility?.display_id && <WorkflowRow icon={Building2} label="Facility ID" detail={facility.display_id} copyValue={facility.display_id} summary/>}
                    <WorkflowRow icon={WalletCards} label="Wallet" detail="Ready" tone="success" summary/>
                    <WorkflowRow icon={result.evidence?.count > 0 ? FileCheck2 : Clock} label="Review evidence" detail={result.evidence?.count > 0 ? `${result.evidence.count} file${result.evidence.count === 1 ? '' : 's'} submitted` : 'Not submitted'} trailingValue="Pending" summary/>
                    {claim?.id && <WorkflowRow icon={Building2} label="Facility ownership claim" detail="Ownership unchanged until approval." trailingValue={claim.status || 'Pending'} summary/>}
                  </WorkflowGroup>
                </div>

                <div className="mt-8">
                  <a href="/" className={primaryClass}>Open Console <ArrowRight className="h-4 w-4" aria-hidden="true" /></a>
                </div>
              </>
            )}
            <div className={hasSubmissionResult ? "mt-2 flex justify-center" : "entry-extras entry-login-centered mt-2"}>
              <a href="mailto:support@ivisit.ng" className="flex h-11 items-center justify-center px-2 rounded-button text-sm font-semibold text-muted-foreground hover:bg-foreground/[0.055] hover:text-foreground">Contact support</a>
              {!hasSubmissionResult && <ThemeToggle size="lg" variant="canvas" />}
            </div>
          </motion.section>
        </main>
      </AtlasEntry>
    </>
  );
};

export default OnboardingSuccessPage;
