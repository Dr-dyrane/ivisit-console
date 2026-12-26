import React from 'react';
import { SettingsGroupedContent } from '../../mobile/settings/SettingsGroupedContent';
import { MobileSettingsGroupsSkeleton } from '../../mobile/settings/MobileSettingsSkeleton';
import { getMobileSettingsProjection } from '../../mobile/settings/mobileSettingsModel';

export const SettingsSheetSkeleton = () => <div data-testid="settings-sheet-skeleton"><MobileSettingsGroupsSkeleton /></div>;

export const SettingsSheet = ({ loading, profile, user, onToggleDarkMode, ...props }) => (
  <section className="min-h-0 min-w-0 flex-1 overflow-y-auto no-scrollbar px-2 pb-6" data-testid="settings-account-sheet">
    {loading ? <SettingsSheetSkeleton /> : (
      <div className="mx-auto max-w-[40rem]">
        <SettingsGroupedContent {...props} profile={profile} {...getMobileSettingsProjection({ profile, user })} onThemeChange={onToggleDarkMode}/>
      </div>
    )}
  </section>
);
