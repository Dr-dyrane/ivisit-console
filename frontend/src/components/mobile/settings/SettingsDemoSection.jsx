import React from 'react';
import { PlayCircle } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { hostedDemoEnabled } from '../../../lib/supabase';
import { canLaunchDemo, enterDemo, exitDemo, isDemoEntryOrigin } from '../../../demo/demoSession';
import { SettingsActionRow, SettingsSection } from './MobileSettingsPrimitives';

export const SettingsDemoSection = () => {
  const auth = useAuth();
  const [failed, setFailed] = React.useState(false);
  if (!hostedDemoEnabled && (!canLaunchDemo(auth) || !isDemoEntryOrigin(window.location))) return null;
  return (
    <SettingsSection label="Demo">
      <SettingsActionRow icon={PlayCircle} title={hostedDemoEnabled ? 'Exit Demo' : 'Enter Demo'}
        detail={failed ? 'Unable to switch sessions. Check browser storage and try again.' : hostedDemoEnabled ? 'Return to your live account' : 'Explore with sample data'}
        value={hostedDemoEnabled ? 'On' : 'Off'}
        onClick={() => { if (!(hostedDemoEnabled ? exitDemo() : enterDemo(auth))) setFailed(true); }}
        toneClass="bg-muted/40 text-muted-foreground" />
    </SettingsSection>
  );
};
