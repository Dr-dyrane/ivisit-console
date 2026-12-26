import React from 'react';

import { MobilePageShell } from '../MobilePageShell';
import { useSkeletonWarmup } from '../canon/Loading';
import { MobileSettingsContent } from './MobileSettingsContent';
import { MobileSettingsSkeleton } from './MobileSettingsSkeleton';
import {
  getMobileSettingsProjection,
  shouldShowMobileSettingsSkeleton,
} from './mobileSettingsModel';

export const MobileSettings = ({
  loading = false,
  profile,
  user,
  avatarUrl,
  avatarFallback,
  displayId,
  darkMode,
  onToggleDarkMode,
  onEditProfile,
  onOpenSecurity,
  onOpenSupport,
  canOpenSupport,
  onSignOut,
  isSigningOut = false,
  isProvider,
  hasDoctorProfile = false,
  doctorProfileLoading = false,
  onOpenDoctor,
  onAvatarError,
}) => {
  // grammar:hero=account-identity-card-is-the-settings-signal-hero
  const warmingUp = useSkeletonWarmup();
  const showSkeleton = shouldShowMobileSettingsSkeleton({ warmingUp, loading, profile, user });
  const projection = getMobileSettingsProjection({ profile, user });


  return (
    <MobilePageShell
      animatePageLoad={false}
      contentClassName="min-h-[calc(100dvh-3rem)] bg-background dark:bg-transparent px-0 pb-32 pt-6 text-foreground"
    >
      {showSkeleton ? (
        <MobileSettingsSkeleton />
      ) : (
        <MobileSettingsContent
          profile={profile}
          avatarUrl={avatarUrl}
          avatarFallback={avatarFallback}
          displayId={displayId}
          darkMode={darkMode}
          onThemeChange={onToggleDarkMode}
          onEditProfile={onEditProfile}
          onOpenSecurity={onOpenSecurity}
          onOpenSupport={onOpenSupport}
          canOpenSupport={canOpenSupport}
          onSignOut={onSignOut}
          isSigningOut={isSigningOut}
          isProvider={isProvider}
          hasDoctorProfile={hasDoctorProfile}
          doctorProfileLoading={doctorProfileLoading}
          onOpenDoctor={onOpenDoctor}
          onAvatarError={onAvatarError}
          {...projection}
        />
      )}
    </MobilePageShell>
  );
};
