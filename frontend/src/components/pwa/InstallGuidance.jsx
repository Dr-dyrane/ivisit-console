import React from 'react';
import { Share, PlusSquare } from 'lucide-react';

// Installed app capabilities are controlled by the browser, not Console.
export function InstallGuidance({ mode }) {
    if (mode === 'ios') return (
        <ol className="space-y-2 text-sm leading-5 text-foreground">
            <li className="flex items-center gap-2"><Share className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" /> <span>In Safari, tap <strong>Share</strong>.</span></li>
            <li className="flex items-center gap-2"><PlusSquare className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden="true" /> <span>Tap <strong>Add to Home Screen</strong>.</span></li>
        </ol>
    );
    if (mode === 'browser') return <p className="text-sm leading-5 text-muted-foreground">Open the browser menu and choose Install app or Add to Home Screen, if offered.</p>;
    return null;
}
