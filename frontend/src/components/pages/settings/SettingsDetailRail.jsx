import React from 'react';
import {
  BadgeCheck,
  } from 'lucide-react';

import { Shimmer } from '../../console/primitives';
import {
  DetailRailShell,
} from '../../console/WorkspaceStage';
import { Avatar, AvatarFallback, AvatarImage } from '../../ui/avatar';
import { formatSettingsAccountName } from './settingsPageModel';

export const SettingsDetailRail = ({
  loading,
  profile,
  user,
  displayId,
  avatarUrl,
  avatarFallback,
  darkMode,
  roleLabel,
  isProvider,
  doctorProfile,
  onAvatarError,
  onOpenSecurity,
  onOpenDoctor,
  embedded = false,
}) => {
  if (loading) {
    return (
      <DetailRailShell embedded={embedded} canvas>
        <div data-testid="settings-detail-rail-skeleton">
          <Shimmer className="h-5 w-28 rounded-pill" />
          <Shimmer className="mt-5 h-40 rounded-modal" />

        </div>
      </DetailRailShell>
    );
  }

  const accountName = formatSettingsAccountName(profile);

  return (
    <DetailRailShell embedded={embedded} canvas>
      <div data-testid="settings-detail-rail" className="px-2 pb-4">
        <div className="surface-card rounded-card mb-8 p-4">
          <div className="flex items-start gap-4">
            <Avatar className="h-16 w-16 shrink-0 rounded-icon bg-background shadow-e2">
              <AvatarImage src={avatarUrl} className="object-cover" onError={onAvatarError} />
              <AvatarFallback className="rounded-icon bg-muted text-xl font-semibold text-muted-foreground">
                {avatarFallback}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <h2 className="text-xl font-bold [overflow-wrap:anywhere] text-foreground" title={accountName}>
                {accountName}
              </h2>

            </div>
          </div>
          <div className="mt-4 flex flex-wrap gap-2">
            <span className="rounded-pill bg-foreground/[0.055] px-3 py-1 text-[11px] font-medium text-muted-foreground dark:bg-white/[0.06]">
              {roleLabel}
            </span>
            {profile?.bvn_verified && (
              <span className="inline-flex items-center gap-1.5 rounded-pill bg-emerald-500/10 px-3 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-200">
                <BadgeCheck className="h-3.5 w-3.5" />
                Identity verified
              </span>
            )}
          </div>
        </div>


      </div>
    </DetailRailShell>
  );
};
