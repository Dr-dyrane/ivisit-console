import React from 'react';
import { COMPACT_DISPLAY_HEADLINE } from '../console/SignalPanel';
import { TabletPageShell } from './TabletPageShell';
import { SettingsSheet } from '../pages/settings/SettingsAccountSheet';
import { SettingsDetailRail } from '../pages/settings/SettingsDetailRail';

export const TabletSettings = ({
  loading,
  profile,
  user,
  displayId,
  avatarUrl,
  avatarFallback,
  darkMode,
  roleLabel,
  isSigningOut,
  isProvider,
  doctorProfile,
  canOpenSupport,
  onAvatarError,
  onToggleDarkMode,
  onEditProfile,
  onOpenSecurity,
  onOpenSupport,
  onOpenDoctor,
  onSignOut,
}) => {
  return (
    <TabletPageShell
      detail={(
        <SettingsDetailRail
          loading={loading}
          profile={profile}
          user={user}
          displayId={displayId}
          avatarUrl={avatarUrl}
          avatarFallback={avatarFallback}
          darkMode={darkMode}
          roleLabel={roleLabel}
          isProvider={isProvider}
          doctorProfile={doctorProfile}
          onAvatarError={onAvatarError}
          onOpenSecurity={onOpenSecurity}
          onOpenDoctor={onOpenDoctor}
          embedded
        />
      )}
    >
      <div className="flex h-full min-h-0 flex-col gap-3">
        <div className="mx-auto w-full max-w-[40rem] px-2 pb-4"><h1 className={COMPACT_DISPLAY_HEADLINE}>Settings</h1></div>

        <SettingsSheet
          loading={loading}
          darkMode={darkMode}
          isSigningOut={isSigningOut}
          isProvider={isProvider}
          hasDoctorProfile={Boolean(doctorProfile)}
          canOpenSupport={canOpenSupport}
          onToggleDarkMode={onToggleDarkMode}
          onEditProfile={onEditProfile}
          onOpenSecurity={onOpenSecurity}
          onOpenSupport={onOpenSupport}
          onOpenDoctor={onOpenDoctor}
          onSignOut={onSignOut}
        />
      </div>
    </TabletPageShell>
  );
};

export default TabletSettings;
