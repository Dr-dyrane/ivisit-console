import React from 'react';
import { COMPACT_DISPLAY_HEADLINE } from '../console/SignalPanel';
import { TabletPageShell } from './TabletPageShell';
import { useTabletLayoutMode } from './useTabletLayoutMode';
import { MobileSettingsContent } from '../mobile/settings/MobileSettingsContent';
import { MobileSettingsSkeleton } from '../mobile/settings/MobileSettingsSkeleton';
import { getMobileSettingsProjection } from '../mobile/settings/mobileSettingsModel';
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
  const layoutMode = useTabletLayoutMode();
  if (layoutMode === 'stacked') {
    return (
      <TabletPageShell>
        <div className="mx-auto w-full max-w-[40rem] pb-8">
          {loading ? <MobileSettingsSkeleton /> : <MobileSettingsContent
            profile={profile} avatarUrl={avatarUrl} avatarFallback={avatarFallback} displayId={displayId}
            darkMode={darkMode} onThemeChange={onToggleDarkMode} onEditProfile={onEditProfile}
            onOpenSecurity={onOpenSecurity} onOpenSupport={onOpenSupport} canOpenSupport={canOpenSupport}
            onSignOut={onSignOut} isSigningOut={isSigningOut} isProvider={isProvider}
            hasDoctorProfile={Boolean(doctorProfile)} onOpenDoctor={onOpenDoctor} onAvatarError={onAvatarError}
            {...getMobileSettingsProjection({ profile, user })}
          />}
        </div>
      </TabletPageShell>
    );
  }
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
