import React from 'react';
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from '../ui/sheet';
import { MOBILE_SHEET_MATERIAL, MOBILE_SHEET_SCRIM, SHARED_MENU_SHEET_WIDTH } from '../mobile/canon/constants';
import { MobileNavMenu } from './MobileNavMenu';
import { DemoEntryConfirmation, useDemoModeSwitch } from '../mobile/settings/SettingsDemoSection';
import { toast } from 'sonner';

// The same role-aware account surface for the standard header and standalone Map.
export function ConsoleMenuSheet({ open, onOpenChange, initialTab = 'menu', useRouteIvi = false, trigger, overMap = false }) {
    // Map notices and Demo chrome sit above ordinary sheets; a modal must own
    // the foreground so the close action cannot be covered by an alert.
    const layer = overMap ? 'z-[2147483647]' : '';
    const demo = useDemoModeSwitch();
    const switchToDemo = () => {
        onOpenChange(false);
        demo.onClick();
    };
    React.useEffect(() => {
        if (demo.failed && !demo.open) toast.error('Unable to switch sessions. Your live account is unchanged.');
    }, [demo.failed, demo.open]);
    return (
        <>
        <Sheet open={open} onOpenChange={onOpenChange}>
            {trigger && <SheetTrigger asChild>{trigger}</SheetTrigger>}
            <SheetContent
                side="left"
                hideCloseButton
                data-mobile-sheet="true"
                overlayClassName={`${MOBILE_SHEET_SCRIM} ${layer}`}
                className={`${SHARED_MENU_SHEET_WIDTH} p-0 ${MOBILE_SHEET_MATERIAL} rounded-r-sheet overflow-hidden ${layer}`}
            >
                <SheetTitle className="sr-only">Navigation</SheetTitle>
                <SheetDescription className="sr-only">
                    Open pages, quick actions, account, and theme controls.
                </SheetDescription>
                <MobileNavMenu onClose={() => onOpenChange(false)} initialTab={initialTab} useRouteIvi={useRouteIvi} showClose closeLabel="Close menu" onSwitchToDemo={demo.liveEntryAvailable || demo.hostedDemoEnabled ? switchToDemo : undefined} demoSwitchActive={demo.hostedDemoEnabled} demoSwitchPending={demo.pending} />
            </SheetContent>
        </Sheet>
        {demo.open && <DemoEntryConfirmation open={demo.open} onClose={demo.close} onConfirm={demo.launch} pending={demo.pending} failed={demo.failed} />}
        </>
    );
}
