import React from 'react';

// One viewport-owned canvas across authenticated routes. Content and split panes
// are lucent above it. No page-local artwork or gradient can create a seam.
export const MobileTodayAtlasLayer = ({today = false}) => (
    <div aria-hidden="true" data-console-canvas data-today-canvas={today?true:undefined} className="pointer-events-none absolute inset-0 overflow-hidden bg-background console-shared-canvas">
        <div className="absolute inset-0" style={{
            background: 'var(--canvas-wash-image)',
        }} />
    </div>
);
