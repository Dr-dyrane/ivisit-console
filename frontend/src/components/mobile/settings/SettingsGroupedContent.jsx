import { SettingsGuideEntry, useWorkspaceGuide } from '../../../features/walkthrough/WalkthroughProvider';
import React, { useId, useState } from 'react';
import { ClipboardList, CreditCard, HelpCircle, KeyRound, LogOut, Mail, Moon, Navigation, Shield, Smartphone, Stethoscope, Sun, UserRound } from 'lucide-react';
import { RowGroupDivider, GROUP_PANEL_FLAT } from '../canon/GroupedList';
import { TapCard } from '../canon/Tap';
import { FEEDBACK_TYPES } from '../../../contexts/FeedbackContext';
import { useNavigation } from '../../../contexts/NavigationContext';
import { SettingsActionRow, SettingsAccountIdRow, SettingsInfoRow, SettingsSection } from './MobileSettingsPrimitives';
import { SettingsDemoSection } from './SettingsDemoSection';
import { SettingsNavigationSection } from './SettingsNavigationSection';

export const SETTINGS_ACTIONS = {
  profile: { title: 'Edit profile', icon: UserRound, toneClass: 'bg-sky-500/10 text-sky-700 dark:text-sky-200', event: 'openProfileModal' },
  security: { title: 'Password and authentication', icon: KeyRound, toneClass: 'bg-emerald-500/10 text-emerald-700 dark:text-emerald-200', event: 'openSecurityModal' },
  doctor: { title: 'Professional profile', icon: Stethoscope, toneClass: 'bg-violet-500/10 text-violet-700 dark:text-violet-200', event: 'openDoctorModal' },
  support: { title: 'Support', icon: HelpCircle, toneClass: 'bg-cyan-500/10 text-cyan-700 dark:text-cyan-200', event: 'openSupportModal' },
};
const Divider = () => <RowGroupDivider family="setting" needed inset={56} />;

const SettingsDisclosure = ({ title, icon, toneClass, children }) => {
  const [expanded, setExpanded] = useState(false);
  const controls = useId();
  return <section data-settings-group={title} data-row-family="setting" className={GROUP_PANEL_FLAT}>
    <SettingsActionRow title={title} icon={icon} toneClass={toneClass}
      expanded={expanded} controls={controls} onClick={() => setExpanded(value => !value)} />
    <div id={controls} hidden={!expanded}>
      {expanded && <><Divider />{children}</>}
    </div>
  </section>;
};

export const SettingsThemeRow = ({ darkMode, onThemeChange }) => (
  <TapCard feedbackVariant={FEEDBACK_TYPES.INFO} role="switch" aria-checked={darkMode} aria-label="Dark mode" onClick={() => onThemeChange?.(!darkMode)}
    className="flex min-h-[64px] w-full items-center gap-3 rounded-inner px-2 py-3 text-left transition-colors hover:bg-foreground/[0.05] focus-visible:bg-foreground/[0.05]">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-icon identity-orb bg-violet-500/10 text-violet-700 dark:text-violet-200">
      {darkMode ? <Moon className="h-4 w-4" aria-hidden="true" /> : <Sun className="h-4 w-4" aria-hidden="true" />}
    </span>
    <span className="min-w-0 flex-1 text-[15px] font-medium">Dark mode</span>
    <span aria-hidden="true" className={`flex h-5 w-9 shrink-0 items-center rounded-pill p-0.5 transition-colors ${darkMode ? 'bg-primary' : 'bg-muted-foreground/30'}`}>
      <span className={`h-4 w-4 rounded-pill bg-white shadow-sm transition-transform motion-reduce:transition-none ${darkMode ? 'translate-x-4' : 'translate-x-0'}`} />
    </span>
  </TapCard>
);

// One disclosure hierarchy for all responsive surfaces. Theme and session actions
// remain immediate; deeper account/security/navigation information opens in place.
export const SettingsGroupedContent = ({
  profile, displayId, accountEmail, hasAccountEmail, phone, darkMode, onThemeChange,
  onEditProfile, onOpenSecurity, onOpenSupport, canOpenSupport = false,
  onSignOut, isSigningOut, isProvider, hasDoctorProfile, doctorProfileLoading, onOpenDoctor,
}) => {
  const { resetAdaptiveNavigation } = useNavigation();
  const guide=useWorkspaceGuide();
  return <div className="space-y-5" data-settings-grouped-content>
    <SettingsDisclosure title="Account" icon={UserRound} toneClass={SETTINGS_ACTIONS.profile.toneClass}>
      <SettingsActionRow {...SETTINGS_ACTIONS.profile} onClick={onEditProfile} />
      <Divider />
      <SettingsInfoRow icon={Mail} title="Email" value={accountEmail} valuePrimary={hasAccountEmail} toneClass="bg-cyan-500/10 text-cyan-700 dark:text-cyan-200" />
      <Divider />
      <SettingsInfoRow icon={Smartphone} title="Phone" value={phone} valuePrimary={Boolean(profile?.phone)} toneClass="bg-amber-500/10 text-amber-700 dark:text-amber-200" />
      <Divider />
      <SettingsInfoRow icon={CreditCard} title="Billing" value="Plan unavailable" valuePrimary={false} toneClass="bg-muted/40 text-muted-foreground" />
      {(displayId || profile?.id) && <><Divider /><SettingsAccountIdRow displayId={displayId} profileId={profile?.id}/></>}
    </SettingsDisclosure>
    {guide && <SettingsSection label="Get started"><SettingsActionRow icon={ClipboardList} title="Setup checklist" onClick={guide.openSetup}/><SettingsGuideEntry embedded/></SettingsSection>}
    <SettingsSection label="Preferences"><SettingsThemeRow darkMode={darkMode} onThemeChange={onThemeChange}/></SettingsSection>
    <SettingsDisclosure title="Security and help" icon={Shield} toneClass={SETTINGS_ACTIONS.security.toneClass}>
      <SettingsActionRow {...SETTINGS_ACTIONS.security} onClick={onOpenSecurity}/>
      {isProvider && <><Divider/><SettingsActionRow {...SETTINGS_ACTIONS.doctor}
        detail={doctorProfileLoading && !hasDoctorProfile ? 'Checking provider details' : hasDoctorProfile ? undefined : 'No professional profile is available'}
        onClick={hasDoctorProfile ? onOpenDoctor : undefined} pending={doctorProfileLoading && !hasDoctorProfile}
        disabled={!doctorProfileLoading && !hasDoctorProfile}/></>}
      <Divider/>
      <SettingsActionRow {...SETTINGS_ACTIONS.support} value={canOpenSupport ? undefined : 'Unavailable'} valuePrimary={false} disabled={!canOpenSupport} onClick={onOpenSupport}/>
    </SettingsDisclosure>
    {resetAdaptiveNavigation && <SettingsDisclosure title="Navigation" icon={Navigation}><SettingsNavigationSection embedded /></SettingsDisclosure>}
    <SettingsSection label="Session">
      <SettingsDemoSection embedded />
      <SettingsActionRow icon={LogOut} title={isSigningOut ? 'Signing out' : 'Sign out'} onClick={onSignOut} pending={isSigningOut}
        destructive toneClass="bg-destructive/10 text-destructive"/>
    </SettingsSection>
  </div>;
};
