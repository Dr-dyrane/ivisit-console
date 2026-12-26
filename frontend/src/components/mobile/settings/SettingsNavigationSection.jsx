import React from 'react';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigation } from '../../../contexts/NavigationContext';
import { SettingsActionRow, SettingsSection } from './MobileSettingsPrimitives';

export const SettingsNavigationSection = () => {
  const { resetAdaptiveNavigation } = useNavigation();
  if (!resetAdaptiveNavigation) return null;
  return <SettingsSection label="Navigation">
    <SettingsActionRow icon={RotateCcw} title="Reset navigation" detail="Restore default dock and menu order"
      onClick={() => { resetAdaptiveNavigation(); toast.success('Navigation reset'); }} />
  </SettingsSection>;
};
