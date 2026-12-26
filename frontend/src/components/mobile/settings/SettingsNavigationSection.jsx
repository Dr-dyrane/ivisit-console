import React from 'react';
import { RotateCcw } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigation } from '../../../contexts/NavigationContext';
import { SettingsActionRow, SettingsSection } from './MobileSettingsPrimitives';

export const SettingsNavigationSection = ({ embedded = false }) => {
  const { resetAdaptiveNavigation } = useNavigation();
  if (!resetAdaptiveNavigation) return null;
  const row = <SettingsActionRow icon={RotateCcw} title="Reset navigation" detail="Restore default dock and menu order"
      disclosure={false} onClick={() => { resetAdaptiveNavigation(); toast.success('Navigation reset'); }} />;
  return embedded ? row : <SettingsSection label="Navigation">{row}</SettingsSection>;
};
