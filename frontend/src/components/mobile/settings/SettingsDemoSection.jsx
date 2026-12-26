import React from 'react';
import { PlayCircle } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { hostedDemoEnabled, demoPreviewEnabled } from '../../../lib/supabase';
import { canLaunchDemo, enterDemo, exitDemo, isDemoEntryOrigin } from '../../../demo/demoSession';
import { SettingsActionRow, SettingsSection } from './MobileSettingsPrimitives';

export const SettingsDemoSection = () => {
  const auth = useAuth();
  const [failed, setFailed] = React.useState(false);
  const localDemo = demoPreviewEnabled && !hostedDemoEnabled;
  if (!demoPreviewEnabled && (!canLaunchDemo(auth) || !isDemoEntryOrigin(window.location))) return null;
  return (
    <SettingsSection label="Demo">
      <SettingsActionRow icon={PlayCircle} title={localDemo ? 'Demo mode' : hostedDemoEnabled ? 'Exit Demo' : 'Enter Demo'}
        detail={localDemo ? 'Manage sample data' : failed ? 'Unable to switch sessions. Check browser storage and try again.' : hostedDemoEnabled ? 'Return to your live account' : 'Explore with sample data'}
        value={demoPreviewEnabled ? 'On' : 'Off'}
        onClick={() => { if (localDemo) { window.dispatchEvent(new Event('ivisit:open-demo-controls')); return; } if (!(hostedDemoEnabled ? exitDemo() : enterDemo(auth))) setFailed(true); }}
        toneClass="bg-muted/40 text-muted-foreground" />
    </SettingsSection>
  );
};
