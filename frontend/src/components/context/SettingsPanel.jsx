import React from 'react';
import { Shimmer } from '../console/primitives';
import { SettingsSection, SettingsActionRow } from '../mobile/settings/MobileSettingsPrimitives';
import { SETTINGS_ACTIONS } from '../mobile/settings/SettingsGroupedContent';
import { afterPanelClose } from './afterQuickActionsClose';

const SettingsPanelSkeleton = () => (
  <div className="space-y-2 py-1" data-testid="settings-panel-skeleton">
    {[0, 1, 2].map(item => <Shimmer key={item} className="h-16 rounded-inner" />)}
  </div>
);

export const SettingsPanel = ({ settingsContext = null }) => {
  const ref = React.useRef(null);
  if (!settingsContext || settingsContext.loading) return <SettingsPanelSkeleton />;
  const dispatchAction = (eventName) => afterPanelClose(ref.current?.closest('[role="dialog"]'),
    () => window.dispatchEvent(new CustomEvent(eventName)));
  const actions = [
    SETTINGS_ACTIONS.profile,
    SETTINGS_ACTIONS.security,
    settingsContext.canManageProfessionalProfile && settingsContext.hasDoctorProfile && SETTINGS_ACTIONS.doctor,
    settingsContext.canOpenSupport && SETTINGS_ACTIONS.support,
  ].filter(Boolean);
  return <div ref={ref} data-settings-quick-actions>
    <SettingsSection label="Account actions">
      {actions.map(action => <SettingsActionRow key={action.title} {...action} onClick={() => dispatchAction(action.event)}/>)}
    </SettingsSection>
  </div>;
};
