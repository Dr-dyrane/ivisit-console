import React from 'react';
import { PlayCircle } from 'lucide-react';
import { useAuth } from '../../../contexts/AuthContext';
import { hostedDemoEnabled, demoPreviewEnabled } from '../../../lib/supabase';
import { canLaunchDemo, isDemoEntryOrigin, skipsDemoReminder } from '../../../demo/demoSession';
import { beginDemoModeTransition } from '../../../demo/demoTransition';
import { SettingsActionRow, SettingsSection } from './MobileSettingsPrimitives';
import { ModalShell } from '../../ui/ModalShell';
import { WorkflowSheetHeader, WorkflowSheetNavigationProvider } from '../canon/WorkflowSheetNavigation';
import { WorkflowPrimary, WorkflowBack } from '../../modals/hospital/HospitalWorkflowLayout';

export const DemoEntryConfirmation = ({ open, onClose, onConfirm, pending, failed }) => {
  const [host, setHost] = React.useState(null);
  const [remember, setRemember] = React.useState(false);
  return <ModalShell isOpen={open} onClose={pending ? () => {} : onClose} size="sm" hideClose workflowSheet
    ariaLabel="Enter Demo mode?" headerSlot={<div ref={setHost} className="px-4 pt-2"/>}
    footer={<div className="space-y-1">
      <WorkflowPrimary onClick={() => onConfirm(remember)} disabled={pending}>{pending ? 'Entering Demo…' : 'Enter Demo'}</WorkflowPrimary>
      <WorkflowBack onClick={onClose} disabled={pending}>Cancel</WorkflowBack>
    </div>}>
    <WorkflowSheetNavigationProvider onClose={onClose} closeDisabled={pending} headerHost={host}>
      {host && <WorkflowSheetHeader title="Enter Demo mode?"/>}
      <div className="px-6 pb-5 pt-2 text-center">
        <span className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-pill bg-foreground/10 text-foreground"><PlayCircle className="h-5 w-5" aria-hidden="true"/></span>
        <p className="text-sm text-muted-foreground">Explore iVisit with sample data. Your live account and records won’t be affected. Return to your live account with Exit Demo at any time.</p>
        <label className="mt-4 flex min-h-11 cursor-pointer items-center justify-center gap-3 rounded-inner px-2 text-sm text-foreground">
          <input type="checkbox" checked={remember} disabled={pending} onChange={event => setRemember(event.target.checked)} className="h-4 w-4 accent-foreground"/>
          Don’t show this again
        </label>
        {failed && <p role="alert" className="mt-2 text-sm text-destructive">Unable to enter Demo. Check browser storage and try again. Your account is unchanged.</p>}
      </div>
    </WorkflowSheetNavigationProvider>
  </ModalShell>;
};

export const useDemoModeSwitch = () => {
  const auth = useAuth();
  const authRef = React.useRef(auth);
  authRef.current = auth;
  const [failed, setFailed] = React.useState(false);
  const [open, setOpen] = React.useState(false);
  const [pending, setPending] = React.useState(false);
  const active = React.useRef(false);
  const localDemo = demoPreviewEnabled && !hostedDemoEnabled;
  const actorId = auth?.user?.id;
  React.useEffect(() => { if (!active.current) { setOpen(false); setFailed(false); } }, [actorId]);
  const launch = async (remember = false) => {
    if (active.current) return;
    active.current = true;
    setFailed(false);
    setPending(true);
    const recover = () => { active.current = false; setPending(false); setFailed(true); };
    const ok = await beginDemoModeTransition(hostedDemoEnabled ? 'exit' : 'enter', {
      getAuth: () => authRef.current?.user?.id === actorId ? authRef.current : null, remember, onFailure: recover,
    });
    if (!ok) recover();
  };
  const onClick = () => {
    if (localDemo) { window.dispatchEvent(new Event('ivisit:open-demo-controls')); return; }
    if (active.current) return;
    setFailed(false);
    if (hostedDemoEnabled || skipsDemoReminder(auth)) void launch();
    else setOpen(true);
  };
  const close = () => { if (!active.current) { setFailed(false); setOpen(false); } };
  const available = demoPreviewEnabled || (canLaunchDemo(auth) && isDemoEntryOrigin(window.location));
  return { available, liveEntryAvailable: available && !demoPreviewEnabled, localDemo, hostedDemoEnabled, pending, failed, open, launch, onClick, close, auth };
};

export const SettingsDemoSection = ({ embedded = false }) => {
  const { available, localDemo, hostedDemoEnabled, pending, failed, open, launch, onClick, close, auth } = useDemoModeSwitch();
  if (!available) return null;
  const rows = (
    <>
      <SettingsActionRow icon={PlayCircle} title={localDemo ? 'Demo mode' : pending ? hostedDemoEnabled ? 'Returning to live…' : 'Entering Demo…' : hostedDemoEnabled ? 'Exit Demo' : 'Enter Demo'}
        detail={localDemo ? 'Manage sample data' : failed ? 'Unable to switch sessions. Check browser storage and try again.' : hostedDemoEnabled ? 'Return to your live account' : 'Explore with sample data'}
        value={demoPreviewEnabled ? 'On' : 'Off'} pending={pending} onClick={onClick}
        disclosure={localDemo || (!hostedDemoEnabled && !skipsDemoReminder(auth))}
        toneClass="bg-muted/40 text-muted-foreground" />
      {open && <DemoEntryConfirmation open={open} onClose={close} onConfirm={launch} pending={pending} failed={failed}/>}
      {failed && !open && <p role="alert" className="px-2 text-sm text-destructive">Your current session is unchanged.</p>}
    </>
  );
  return embedded ? rows : <SettingsSection label="Demo">{rows}</SettingsSection>;
};
