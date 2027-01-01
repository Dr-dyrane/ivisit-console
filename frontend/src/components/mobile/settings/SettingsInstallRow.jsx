import React, { useId, useState } from 'react';
import { Download } from 'lucide-react';
import { SettingsActionRow } from './MobileSettingsPrimitives';
import { InstallGuidance } from '../../pwa/InstallGuidance';
import { usePWAContext } from '../../../contexts/PWAContext';

export function SettingsInstallRow() {
    const pwa = usePWAContext();
    const [expanded, setExpanded] = useState(false);
    const [error, setError] = useState(false);
    const controls = useId();
    if (pwa.isInstalled || !pwa.installMode) return null;
    const native = pwa.installMode === 'native';
    const install = async () => {
        if (!native) {
            setExpanded(value => !value);
            return;
        }
        setError(false);
        const accepted = await pwa.promptInstall();
        if (!accepted) {
            setError(true);
            setExpanded(true);
        }
    };
    return <>
        <SettingsActionRow icon={Download} title="Install iVisit" pending={pwa.isPromptingInstall}
            onClick={install} expanded={native ? undefined : expanded} controls={native ? undefined : controls}
            disclosure={!native} />
        {!native && expanded && <div id={controls} className="px-3 pb-4 pl-14">
            {error && <p role="status" className="mb-2 text-sm text-muted-foreground">Installation was not completed.</p>}
            <InstallGuidance mode={pwa.installMode} />
        </div>}
    </>;
}
