import React from 'react';

import { WorkspaceStage, useWayfindingNav } from '../../console/WorkspaceStage';
import { SettingsSheet } from './SettingsAccountSheet';
import { SettingsDetailRail } from './SettingsDetailRail';
export const SettingsDesktopWorkspace = ({
  moduleRailItems,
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
  doctorProfileLoading,
  canOpenSupport,
  onAvatarError,
  onToggleDarkMode,
  onEditProfile,
  onOpenSecurity,
  onOpenSupport,
  onOpenDoctor,
  onSignOut,
}) => {
  const { routingPath, handleRailNavigate } = useWayfindingNav();
  return (
    <WorkspaceStage
      moduleRailItems={moduleRailItems}
      activePath="/settings"
      routingPath={routingPath}
      onRailNavigate={handleRailNavigate}
      rail={(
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
        />
      )}
    >

      <SettingsSheet
        profile={profile} user={user} displayId={displayId} doctorProfileLoading={doctorProfileLoading}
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
    </WorkspaceStage>
  );
};

export default SettingsDesktopWorkspace;
