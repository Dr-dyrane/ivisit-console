import React from 'react';

// Filled counterparts of the established iVisit destination identities.
// Knockouts are actual negative space (even-odd), not colored strokes;
// the same glyph reads against light and dark translucent dock materials.
const glyphs = {
  today: 'M4.5 2.5h6A1.5 1.5 0 0 1 12 4v6.5a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 3 10.5V4a1.5 1.5 0 0 1 1.5-1.5ZM15.5 2.5h4A1.5 1.5 0 0 1 21 4v3.5A1.5 1.5 0 0 1 19.5 9h-4A1.5 1.5 0 0 1 14 7.5V4a1.5 1.5 0 0 1 1.5-1.5ZM4.5 14h6a1.5 1.5 0 0 1 1.5 1.5V20a1.5 1.5 0 0 1-1.5 1.5h-6A1.5 1.5 0 0 1 3 20v-4.5A1.5 1.5 0 0 1 4.5 14Zm11-3h4a1.5 1.5 0 0 1 1.5 1.5V20a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 14 20v-7.5a1.5 1.5 0 0 1 1.5-1.5Z',
  emergencies: 'M9 3.5A2 2 0 0 1 11 1.5h2a2 2 0 0 1 2 2h2A3 3 0 0 1 20 6.5V19a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6.5a3 3 0 0 1 3-3h2Zm1 1v1h4v-1h-4ZM8 9v2h8V9H8Zm0 4v2h8v-2H8Zm0 4v2h6v-2H8Z',
  map: 'M2 5.5 8 3v15l-6 2.5V5.5Zm8-2.4 5 2.2v15.6l-5-2.2V3.1ZM17 5.3 22 3v15.6l-5 2.3V5.3Z',
  statistics: 'M3 14a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 8 14v6a1.5 1.5 0 0 1-1.5 1.5h-2A1.5 1.5 0 0 1 3 20v-6Zm6.5-5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 9v11a1.5 1.5 0 0 1-1.5 1.5h-2A1.5 1.5 0 0 1 9.5 20V9ZM16 4a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 21 4v16a1.5 1.5 0 0 1-1.5 1.5h-2A1.5 1.5 0 0 1 16 20V4Z',
  hospitals: 'M7 2h10a2 2 0 0 1 2 2v5h2a1 1 0 0 1 1 1v11h-8v-6h-4v6H2V10a1 1 0 0 1 1-1h2V4a2 2 0 0 1 2-2Zm4 3v2H9v2h2v2h2V9h2V7h-2V5h-2ZM4 12v2h2v-2H4Zm14 0v2h2v-2h-2Z',
  ambulances: 'M2 5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v3h3l3 5v5h-2a3.5 3.5 0 0 1-7 0H9a3.5 3.5 0 0 1-7 0H1V7a2 2 0 0 1 1-2Zm5 1v2H5v2h2v2h2v-2h2V8H9V6H7Zm10 4v3h3l-2-3h-1ZM5.5 16a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm11 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z',
  visits: 'M7 2h2v2h6V2h2v2h2a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h2V2ZM4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9H4Zm3 3h3v3H7v-3Zm5 0h3v3h-3v-3Zm-5 5h3v2H7v-2Z',
  approvals: 'M5 2h9l5 5v5.5a6 6 0 1 0 0 9H5a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm8 1v5h5l-5-5Zm-6 9v2h6v-2H7Zm.5 4v2H12v-2H7.5ZM18 13a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm-1 5.4-1.5-1.5-1.2 1.2 2.7 2.7 4.4-4.4-1.2-1.2-3.2 3.2Z',
  staff: 'M12 2a4.3 4.3 0 1 1 0 8.6A4.3 4.3 0 0 1 12 2ZM4 21v-2.5a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7V21H4Zm4-6v2.5H5.5v2H8V22h2v-2.5h2.5v-2H10V15H8Z',
  settings: 'M10 2h4l.6 2.5 2 .9 2.2-1.3 2.8 2.8-1.3 2.2.9 2 2.5.6v4l-2.5.6-.9 2 1.3 2.2-2.8 2.8-2.2-1.3-2 .9L14 24h-4l-.6-2.5-2-.9-2.2 1.3-2.8-2.8 1.3-2.2-.9-2L.3 14.3v-4l2.5-.6.9-2-1.3-2.2 2.8-2.8 2.2 1.3 2-.9L10 2ZM12 8a4.2 4.2 0 1 0 0 8.4A4.2 4.2 0 0 0 12 8Z',
  payments: 'M4 4h15a2 2 0 0 1 2 2v2H5a1 1 0 1 0 0 2h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Zm14 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  insurance: 'M12 2 21 5.5v6c0 5-3.7 9-9 11-5.3-2-9-6-9-11v-6L12 2Zm-1.4 12.2-3-3-1.4 1.4 4.4 4.4 7.2-7.2-1.4-1.4-5.8 5.8Z',
  users: 'M9 2.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm8.5 1a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7ZM1 21v-2a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v2H1Zm17-8.6a6 6 0 0 1 5 5.9V21h-4v-2a9 9 0 0 0-1-4v-2.6Z',
  organizations: 'M3 3h11v18H3V3Zm3 3v2h2V6H6Zm4 0v2h2V6h-2ZM6 10v2h2v-2H6Zm4 0v2h2v-2h-2ZM7 16v5h3v-5H7Zm9-7h5v12h-5V9Zm1.5 3v2h2v-2h-2Zm0 4v2h2v-2h-2Z',
  news: 'M3 3h15a2 2 0 0 1 2 2v14h1v-9h2v9a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 4v2h11V7H5Zm0 4v6h5v-6H5Zm7 0v2h4v-2h-4Zm0 4v2h4v-2h-4Z',
  support: 'M12 2a10 10 0 1 1 0 20 10 10 0 0 1 0-20ZM6 6l3 3a4.2 4.2 0 0 0 0 6l-3 3a8 8 0 0 1 0-12Zm12 0a8 8 0 0 1 0 12l-3-3a4.2 4.2 0 0 0 0-6l3-3Zm-6 2.5a3.5 3.5 0 1 0 0 7 3.5 3.5 0 0 0 0-7Z',
  subscriptions: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm0 3 8 6 8-6V6l-8 5.7L4 6v1Z',
  pricing: 'M12 2 22 12l-10 10L2 12 12 2Zm0 4v1.3c-2.4.3-3.5 1.7-3.5 3.3 0 3.6 5.2 2.9 5.2 4.6 0 .7-.7 1.1-1.8 1.1-1.1 0-2.1-.5-3-1.3l-1.2 1.6c.9.9 2.1 1.5 3.5 1.7V20h1.6v-1.7c2.3-.3 3.5-1.7 3.5-3.4 0-3.7-5.2-3-5.2-4.6 0-.6.6-1 1.5-1 1 0 1.8.4 2.6 1l1.1-1.6c-.8-.7-1.7-1.2-3-1.4V6H12Z',
};
export function DockGlyph({ id }) {
  return <svg data-dock-glyph={id} aria-hidden="true" focusable="false" viewBox="0 0 24 24" className="compact-dock-icon" fill="currentColor" stroke="none">
    <path fillRule="evenodd" clipRule="evenodd" d={glyphs[id] || glyphs.today}/>
  </svg>;
}
