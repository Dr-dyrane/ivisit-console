import React from 'react';

// Filled counterparts of the established iVisit destination identities.
// Knockouts are actual negative space (even-odd), not colored strokes;
// the same glyph reads against light and dark translucent dock materials.
const glyphs = Object.freeze({
  search: 'M10 2a8 8 0 0 1 6.9 12l4.7 4.7a2 2 0 0 1-2.8 2.8l-4.7-4.7A8 8 0 1 1 10 2Zm0 3a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z',
  notifications: 'M12 2a7.4 7.4 0 0 1 7.4 7.4v4.3l1.4 2a1.4 1.4 0 0 1-1.2 2.3H4.4a1.4 1.4 0 0 1-1.2-2.3l1.4-2V9.4A7.4 7.4 0 0 1 12 2ZM8.7 19.5h6.6a3.4 3.4 0 0 1-6.6 0Z',
  today: 'M10.7 2.8a2 2 0 0 1 2.6 0l7.2 5.8A4 4 0 0 1 22 11.7v7.5a2.8 2.8 0 0 1-2.8 2.8h-3.4a1.5 1.5 0 0 1-1.5-1.5v-4.9a1.5 1.5 0 0 0-1.5-1.5h-1.6a1.5 1.5 0 0 0-1.5 1.5v4.9A1.5 1.5 0 0 1 8.2 22H4.8A2.8 2.8 0 0 1 2 19.2v-7.5a4 4 0 0 1 1.5-3.1l7.2-5.8Z',
  emergencies: 'M8.9 3.5A3 3 0 0 1 12 1.7a3 3 0 0 1 3.1 1.8H17a3 3 0 0 1 3 3V19a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V6.5a3 3 0 0 1 3-3h1.9ZM12 3.2a1.3 1.3 0 0 0-1.3 1.3v.9h2.6v-.9A1.3 1.3 0 0 0 12 3.2ZM7 13h2.5l1.3-3.1a1 1 0 0 1 1.9.1l1.2 4.1.9-1.1H17v1.8h-1.3l-1.5 1.9a1 1 0 0 1-1.8-.3l-.9-3-1 2.4H7V13Z',
  // A soft, filled location silhouette with a genuine negative-space center.
  map: 'M12 2C6.8 2 3 5.9 3 10.6c0 4.4 4.3 8.7 7.5 11.1a2.5 2.5 0 0 0 3 0C16.7 19.3 21 15 21 10.6 21 5.9 17.2 2 12 2Zm0 4.7a3.6 3.6 0 1 0 0 7.2 3.6 3.6 0 0 0 0-7.2Z',
  statistics: 'M3 14a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 8 14v6a1.5 1.5 0 0 1-1.5 1.5h-2A1.5 1.5 0 0 1 3 20v-6Zm6.5-5a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 14.5 9v11a1.5 1.5 0 0 1-1.5 1.5h-2A1.5 1.5 0 0 1 9.5 20V9ZM16 4a1.5 1.5 0 0 1 1.5-1.5h2A1.5 1.5 0 0 1 21 4v16a1.5 1.5 0 0 1-1.5 1.5h-2A1.5 1.5 0 0 1 16 20V4Z',
  hospitals: 'M10.7 2.9a2 2 0 0 1 2.6 0l7.8 5.5a2 2 0 0 1 .9 1.6v9.2a2.8 2.8 0 0 1-2.8 2.8H4.8A2.8 2.8 0 0 1 2 19.2V10a2 2 0 0 1 .9-1.6l7.8-5.5ZM10.2 8v3.2H7v3.6h3.2V18h3.6v-3.2H17v-3.6h-3.2V8h-3.6Z',
  beds: 'M3.5 4.5a1.5 1.5 0 0 1 1.5 1.5v5h4V8h9a4 4 0 0 1 4 4v7a1.5 1.5 0 0 1-3 0v-1H5v1a1.5 1.5 0 0 1-3 0V6a1.5 1.5 0 0 1 1.5-1.5ZM7 6.5A1.75 1.75 0 1 0 7 10a1.75 1.75 0 0 0 0-3.5Z',
  ambulances: 'M2.5 5h10.7a2 2 0 0 1 2 2v1.5h3a2 2 0 0 1 1.7 1l3.1 4.8v3.1a2 2 0 0 1-2 2h-1.1a3.4 3.4 0 0 1-6.4 0H9.4a3.4 3.4 0 0 1-6.4 0h-.5A1.5 1.5 0 0 1 1 17.9V6.5A1.5 1.5 0 0 1 2.5 5ZM7 7.5v2.3H4.7v2.4H7v2.3h2.4v-2.3h2.3V9.8H9.4V7.5H7Zm9.6 3v4.3h4.2l-2.8-4.3h-1.4ZM6.2 16.8a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Zm10.5 0a1.4 1.4 0 1 0 0 2.8 1.4 1.4 0 0 0 0-2.8Z',
  visits: 'M7 2h2v2h6V2h2v2h2a3 3 0 0 1 3 3v12a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h2V2ZM4 9v10a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1V9H4Zm3 3h3v3H7v-3Zm5 0h3v3h-3v-3Zm-5 5h3v2H7v-2Z',
  approvals: 'M6 2h8.6l5.4 5.4V20a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm7.5 1.9V9h5.1l-5.1-5.1ZM8.7 14.1l-1.4 1.4 3.3 3.3 6.3-6.3-1.4-1.4-4.9 4.9-1.9-1.9Z',
  staff: 'M12 2.2a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9ZM11 12.2h2a7.8 7.8 0 0 1 7.8 7.8v.4a1.4 1.4 0 0 1-1.4 1.4H4.6a1.4 1.4 0 0 1-1.4-1.4V20a7.8 7.8 0 0 1 7.8-7.8Zm4.2 2.7v1.8h-1.8v2h1.8v1.8h2v-1.8H19v-2h-1.8v-1.8h-2Z',
  settings: 'M8.90 4.52L10.25 4.09L10.26 2.15L13.74 2.15L13.75 4.09L15.10 4.52L15.10 4.52L16.35 5.17L17.74 3.81L20.19 6.26L18.83 7.65L19.48 8.90L19.48 8.90L19.91 10.25L21.85 10.26L21.85 13.74L19.91 13.75L19.48 15.10L19.48 15.10L18.83 16.35L20.19 17.74L17.74 20.19L16.35 18.83L15.10 19.48L15.10 19.48L13.75 19.91L13.74 21.85L10.26 21.85L10.25 19.91L8.90 19.48L8.90 19.48L7.65 18.83L6.26 20.19L3.81 17.74L5.17 16.35L4.52 15.10L4.52 15.10L4.09 13.75L2.15 13.74L2.15 10.26L4.09 10.25L4.52 8.90L4.52 8.90L5.17 7.65L3.81 6.26L6.26 3.81L7.65 5.17L8.90 4.52ZM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  payments: 'M4 4h15a2 2 0 0 1 2 2v2H5a1 1 0 1 0 0 2h16a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H4a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3Zm14 9a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3Z',
  insurance: 'M12 2 21 5.5v6c0 5-3.7 9-9 11-5.3-2-9-6-9-11v-6L12 2Zm-1.4 12.2-3-3-1.4 1.4 4.4 4.4 7.2-7.2-1.4-1.4-5.8 5.8Z',
  users: 'M9 2.5a4.5 4.5 0 1 1 0 9 4.5 4.5 0 0 1 0-9Zm8.5 1a3.5 3.5 0 1 1 0 7 3.5 3.5 0 0 1 0-7ZM1 21v-2a7 7 0 0 1 7-7h2a7 7 0 0 1 7 7v2H1Zm17-8.6a6 6 0 0 1 5 5.9V21h-4v-2a9 9 0 0 0-1-4v-2.6Z',
  organizations: 'M3 3h11v18H3V3Zm3 3v2h2V6H6Zm4 0v2h2V6h-2ZM6 10v2h2v-2H6Zm4 0v2h2v-2h-2ZM7 16v5h3v-5H7Zm9-7h5v12h-5V9Zm1.5 3v2h2v-2h-2Zm0 4v2h2v-2h-2Z',
  news: 'M3 3h15a2 2 0 0 1 2 2v14h1v-9h2v9a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Zm2 4v2h11V7H5Zm0 4v6h5v-6H5Zm7 0v2h4v-2h-4Zm0 4v2h4v-2h-4Z',
  support: 'M12 2.2a9.8 9.8 0 0 1 9.8 9.8v3.5a3.5 3.5 0 0 1-3.5 3.5H16a4 4 0 0 1-4 3h-2a1.5 1.5 0 0 1 0-3h2a1.5 1.5 0 0 0 1.5-1.5V13a1.5 1.5 0 0 1 1.5-1.5h3.8a6.8 6.8 0 0 0-13.6 0H9A1.5 1.5 0 0 1 10.5 13v4.5A1.5 1.5 0 0 1 9 19H5.7a3.5 3.5 0 0 1-3.5-3.5V12A9.8 9.8 0 0 1 12 2.2Z',
  subscriptions: 'M4 4h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm0 3 8 6 8-6V6l-8 5.7L4 6v1Z',
  pricing: 'M4 4h10.7a2 2 0 0 1 1.5.6l5.8 6a2 2 0 0 1 0 2.8l-5.8 6a2 2 0 0 1-1.5.6H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Zm13.3 6.2a1.8 1.8 0 1 0 0 3.6 1.8 1.8 0 0 0 0-3.6ZM8.5 6.3v1.3C6.9 8 6 9 6 10.4c0 3 4 2.7 4 4.2 0 .6-.5.9-1.2.9-.9 0-1.6-.4-2.2-.9l-1 1.5a5 5 0 0 0 2.9 1.2v1.3H10v-1.4c1.5-.4 2.4-1.4 2.4-2.8 0-3-4-2.7-4-4.1 0-.5.4-.8 1.1-.8.8 0 1.4.3 2 .7l.9-1.5A4.8 4.8 0 0 0 10 7.6V6.3H8.5Z',
});

// Canonical path-to-glyph mapping is shared by every destination surface.
// Menu IDs and morph-dock IDs intentionally differ; aliases never create
// distinct artwork for the same destination.
const aliases = Object.freeze({
  home: 'today', requests: 'emergencies', analytics: 'statistics',
  doctors: 'staff', verification: 'approvals', wallet: 'payments', help: 'support',
});
const routeGlyphs = Object.freeze({
  '/': 'today', '/search': 'search', '/notifications': 'notifications',
  '/hospitals': 'hospitals', '/emergencies': 'emergencies', '/map': 'map',
  '/analytics': 'statistics', '/doctors': 'staff', '/visits': 'visits',
  '/settings': 'settings', '/ambulances': 'ambulances', '/verification': 'approvals',
  '/wallet': 'payments', '/insurance': 'insurance', '/users': 'users',
  '/organizations': 'organizations', '/health-news': 'news',
  '/support-tickets': 'support', '/subscriptions': 'subscriptions', '/pricing': 'pricing',
});
const lookup = (object, key) => Object.prototype.hasOwnProperty.call(object, key) ? object[key] : undefined;
export const resolveDockGlyphId = id => lookup(routeGlyphs, id) || lookup(aliases, id) || (lookup(glyphs, id) ? id : undefined);
export const hasDockGlyph = id => Boolean(resolveDockGlyphId(id));
export function DockGlyph({ id, size = 24, className = 'phone-dock-glyph compact-dock-icon' }) {
  const canonicalId = resolveDockGlyphId(id);
  if (!canonicalId) return null;
  return <svg data-dock-glyph={canonicalId} aria-hidden="true" focusable="false" viewBox="0 0 24 24" width={size} height={size} className={className} fill="currentColor" stroke="none">
    <path fillRule="evenodd" clipRule="evenodd" d={glyphs[canonicalId]}/>
  </svg>;
}
