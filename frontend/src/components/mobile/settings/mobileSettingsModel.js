import {
  formatSettingsAccountName,
  formatSettingsRoleLabel,
} from '../../pages/settings/settingsPageModel';

export const getMobileSettingsProjection = ({ profile, user }) => ({
  hasAccountEmail: Boolean(user?.email || profile?.email),
  accountEmail: user?.email || profile?.email || 'Not set',
  phone: profile?.phone || 'Not set',
  roleLabel: formatSettingsRoleLabel(profile?.role, { omitEmpty: true, providerType: profile?.provider_type }),
  displayName: formatSettingsAccountName(profile, 'Your account'),
});

export const shouldShowMobileSettingsSkeleton = ({ warmingUp, loading, profile, user }) => (
  warmingUp || loading || (!profile && !user)
);
