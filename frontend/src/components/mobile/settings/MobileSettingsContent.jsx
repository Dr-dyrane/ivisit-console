import React from 'react';
import { BadgeCheck } from 'lucide-react';

import { COMPACT_DISPLAY_HEADLINE } from '../../console/SignalPanel';
import { Avatar, AvatarFallback, AvatarImage } from '../../ui/avatar';
import { Badge } from '../../ui/badge';
import { SettingsGroupedContent } from './SettingsGroupedContent';

export const MobileSettingsContent = ({
  profile,
  avatarUrl,
  avatarFallback,
  displayId,
  darkMode,
  accountEmail,
  hasAccountEmail,
  phone,
  roleLabel,
  displayName,
  onThemeChange,
  onEditProfile,
  onOpenSecurity,
  onOpenSupport,
  canOpenSupport = false,
  onSignOut,
  isSigningOut,
  isProvider,
  hasDoctorProfile,
  doctorProfileLoading,
  onOpenDoctor,
  onAvatarError,
}) => (
  <div className="space-y-5 px-4">
    <section>
      <div className="surface-card rounded-card p-4">
        <div className="flex items-center gap-3">
          <Avatar className="h-16 w-16 shrink-0 rounded-icon">
            <AvatarImage src={avatarUrl} className="object-cover" onError={onAvatarError} />
            <AvatarFallback className="bg-muted text-xl font-bold text-muted-foreground">
              {avatarFallback}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <h1 className={COMPACT_DISPLAY_HEADLINE}>
              {displayName}
            </h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <Badge className="rounded-pill bg-muted/40 text-[11px] font-semibold text-muted-foreground">
                {roleLabel}
              </Badge>
              {profile?.bvn_verified && (
                <Badge className="rounded-pill bg-emerald-500/10 text-[11px] font-semibold text-emerald-700 dark:text-emerald-200">
                  <BadgeCheck className="mr-1 h-3 w-3" />
                  Identity verified
                </Badge>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>

    <SettingsGroupedContent surface="page" {...{profile, displayId, darkMode, accountEmail, hasAccountEmail, phone, onThemeChange,
      onEditProfile, onOpenSecurity, onOpenSupport, canOpenSupport, onSignOut, isSigningOut,
      isProvider, hasDoctorProfile, doctorProfileLoading, onOpenDoctor}} />
  </div>
);
