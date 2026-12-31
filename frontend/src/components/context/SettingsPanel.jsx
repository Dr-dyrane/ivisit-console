import React from 'react';
import { Shimmer } from '../console/primitives';
import { SettingsActionRow } from '../mobile/settings/MobileSettingsPrimitives';
import { GroupPanel } from '../mobile/canon/GroupedList';
import { SETTINGS_ACTIONS } from '../mobile/settings/SettingsGroupedContent';
import { afterPanelClose } from './afterQuickActionsClose';

const SettingsPanelSkeleton = () => (
  <div className="space-y-2 py-1" data-testid="settings-panel-skeleton">
    {[0, 1, 2].map(item => <div key={item} className="flex min-h-[64px] items-center gap-3 rounded-inner px-2 py-3"><Shimmer className="h-9 w-9 shrink-0 rounded-icon"/><Shimmer className="h-4 w-2/5 rounded-inner"/></div>)}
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
    <GroupPanel label="Account actions" frosted={false} family="setting" surface="canvas">
      {actions.map(action => <SettingsActionRow key={action.title} {...action} onClick={() => dispatchAction(action.event)}/>)}
    </GroupPanel>
  </div>;
};
