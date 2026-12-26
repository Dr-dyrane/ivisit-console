import React from 'react';
import { CreditCard, HelpCircle, KeyRound, LogOut, Moon, Stethoscope, Sun, UserRound } from 'lucide-react';
import { Shimmer } from '../../console/primitives';
import { Switch } from '../../ui/switch';
import { RowGroupDivider } from '../../mobile/canon/GroupedList';
import { SettingsActionRow, SettingsInfoRow, SettingsSection } from '../../mobile/settings/MobileSettingsPrimitives';
import { SettingsDemoSection } from '../../mobile/settings/SettingsDemoSection';
import { SettingsNavigationSection } from '../../mobile/settings/SettingsNavigationSection';

export const SettingsSheetSkeleton = ({ rowCount }) => (
  <div className="space-y-2" data-testid="settings-sheet-skeleton">
    {Array.from({ length: rowCount }).map((_, index) => (
      <Shimmer key={index} className="h-16 rounded-inner" />
    ))}
  </div>
);

export const SettingsSheet = ({
  loading, darkMode, isSigningOut, isProvider, hasDoctorProfile, canOpenSupport,
  onToggleDarkMode, onEditProfile, onOpenSecurity, onOpenSupport, onOpenDoctor, onSignOut,
}) => (
  <section className="min-h-0 min-w-0 flex-1 overflow-y-auto no-scrollbar px-2 pb-6"
    data-testid="settings-account-sheet">
    {loading ? <SettingsSheetSkeleton rowCount={isProvider ? 7 : 6} /> : (
      <div className="mx-auto max-w-[40rem] space-y-8">
        <SettingsSection label="Account">
          <SettingsActionRow icon={UserRound} title="Edit profile" onClick={onEditProfile}
            toneClass="bg-sky-500/10 text-sky-700 dark:text-sky-200" />
          <RowGroupDivider family="setting" needed inset={56} />
          <SettingsInfoRow icon={CreditCard} title="Billing" value="Plan unavailable"
            toneClass="bg-muted/40 text-muted-foreground" />
        </SettingsSection>
        <SettingsSection label="Preferences">
          <div className="flex min-h-[64px] items-center gap-3 px-2 py-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-icon bg-violet-500/10 text-violet-700 dark:text-violet-200">
              {darkMode ? <Moon size={16} /> : <Sun size={16} />}
            </span>
            <span className="min-w-0 flex-1 text-[15px] font-medium">Dark mode</span>
            <Switch checked={darkMode} onCheckedChange={onToggleDarkMode} aria-label="Toggle dark mode" />
          </div>
        </SettingsSection>
        <SettingsSection label="Security and help">
          <SettingsActionRow icon={KeyRound} title="Password and authentication" onClick={onOpenSecurity}
            toneClass="bg-emerald-500/10 text-emerald-700 dark:text-emerald-200" />
          {isProvider && <>
            <RowGroupDivider family="setting" needed inset={56} />
            <SettingsActionRow icon={Stethoscope} title="Professional profile" onClick={onOpenDoctor}
              disabled={!hasDoctorProfile} value={hasDoctorProfile ? undefined : 'Unavailable'}
              toneClass="bg-violet-500/10 text-violet-700 dark:text-violet-200" />
          </>}
          <RowGroupDivider family="setting" needed inset={56} />
          <SettingsActionRow icon={HelpCircle} title="Support" onClick={onOpenSupport}
            disabled={!canOpenSupport} value={canOpenSupport ? undefined : 'Unavailable'}
            toneClass="bg-cyan-500/10 text-cyan-700 dark:text-cyan-200" />
        </SettingsSection>
        <SettingsNavigationSection />
        <SettingsDemoSection />
        <SettingsSection label="Session">
          <SettingsActionRow icon={LogOut} title={isSigningOut ? 'Signing out...' : 'Sign out'}
            onClick={onSignOut} pending={isSigningOut} destructive toneClass="bg-destructive/10 text-destructive" />
        </SettingsSection>
      </div>
    )}
  </section>
);
