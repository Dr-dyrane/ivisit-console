import React, { useId } from 'react';
import { HospitalSpatialGlyph } from '../pages/hospitals/HospitalSpatialGlyph';
import {IdentityArtwork} from './IdentityArtwork';

// Identity, not a control icon: each destination is a small sculpted object
// with its own silhouette, a single illumination direction and inherited ink.
// No colored backing plate; the parent preserves its existing row geometry.
const ART = {
  // Entry choice only. Keep the Doctors navigation identity unchanged.
  clinic: {
    shape: 'M6 16 20 6l15 10v17a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2Z',
    details: <>
      <path d="M6 17 20 7l15 10v3L20 10 6 20Z" fill="#152033" opacity=".25"/>
      <path d="M4 17 20 5l17 12" fill="none" stroke="currentColor" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round"/>
      <path d="M4 16 20 4l17 12" fill="none" stroke="#fff" strokeOpacity=".64" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round"/>
      <path d="M18 12h4v3h3v4h-3v3h-4v-3h-3v-4h3Z" fill="#fff"/>
      <path d="M10 24h4v5h-4zm17 0h4v5h-4z" fill="#fff" fillOpacity=".8"/>
      <path d="M17 35V25h7v10" fill="#17243a" opacity=".68"/>
      <path d="M16 24h9" stroke="#fff" strokeWidth="2" strokeLinecap="round"/>
    </>,
  },
  '/emergencies': {
    shape: 'M10 6h20a3 3 0 0 1 3 3v24a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3Z',
    details: <><rect x="12" y="9" width="16" height="23" rx="2" fill="#fff" fillOpacity=".89"/><path d="M15 5h10a2 2 0 0 1 2 2v5H13V7a2 2 0 0 1 2-2Z" fill="currentColor"/><path d="m15 19 2 2 4-5m-6 10 2 2 4-5" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round"/><path d="M22 19h3m-3 7h3" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round"/></>,
  },
  '/ambulances': {
    shape: 'M4 13a3 3 0 0 1 3-3h18a3 3 0 0 1 3 3v4h4l5 8v7H4Z',
    details: <><path d="M6 13h19v12H6Z" fill="var(--spatial-medical-body,#fff)" fillOpacity=".87"/><path d="M13 15h5v3h3v5h-3v3h-5v-3h-3v-5h3Z" fill="var(--spatial-medical-emblem,currentColor)"/><path d="M29 19h2.5l3.5 5h-6Z" fill="var(--spatial-window-highlight,#fff)" fillOpacity=".75"/><path d="M4 28h32v3H4Z" fill="currentColor" opacity=".7"/><rect x="23" y="7" width="5" height="3" rx="1.5" fill="#f4a4a9"/><circle cx="12" cy="33" r="4.8" fill="#17243a"/><circle cx="30" cy="33" r="4.8" fill="#17243a"/><circle cx="12" cy="33" r="2" fill="#cbd5e1"/><circle cx="30" cy="33" r="2" fill="#cbd5e1"/></>,
  },
  '/pricing': {
    shape: 'M20 4a16 16 0 1 1 0 32 16 16 0 0 1 0-32Z',
    details: <><circle cx="20" cy="20" r="12" fill="none" stroke="#fff" strokeOpacity=".45" strokeWidth="1.4"/><path d="M25.5 13.5c-1.5-1.8-3.4-2.2-5.5-2.2-3 0-5 1.7-5 4s2.2 3.4 5 4.2 5 2.3 5 4.6-2.2 4.4-5.3 4.4c-2.7 0-4.8-.8-6.2-2.5M20 9v22" fill="none" stroke="#fff" strokeWidth="2.9" strokeLinecap="round"/></>,
  },
  '/map': {
    shape: 'M20 4c-8 0-14 6-14 14 0 9.2 14 18 14 18s14-8.8 14-18C34 10 28 4 20 4Z',
    details: <circle cx="20" cy="17.5" r="6.2" fill="#fff" fillOpacity=".92"/>,
  },
  '/visits': {
    shape: 'M6 10a4 4 0 0 1 4-4h20a4 4 0 0 1 4 4v23a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z',
    details: <><path d="M8 15h24v17H8Z" fill="#fff" fillOpacity=".91"/><path d="M13 4v8m14-8v8" stroke="#fff" strokeWidth="3" strokeLinecap="round"/><path d="m14 23 4 4 8-8" stroke="currentColor" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/></>,
  },
  '/support-tickets': {
    shape: 'M8 8h24a4 4 0 0 1 4 4v15a4 4 0 0 1-4 4H19l-9 6v-6H8a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4Z',
    details: <><path d="M15 16a5 5 0 0 1 10 0c0 3-5 3.4-5 6" stroke="#fff" strokeWidth="2.8" strokeLinecap="round" fill="none"/><circle cx="20" cy="26" r="1.7" fill="#fff"/></>,
  },
  '/analytics': {
    shape: 'M5 24h8v12H5ZM16 15h8v21h-8ZM27 5h8v31h-8Z',
    details: <><path d="M5 24h8v3H5Zm11-9h8v3h-8ZM27 5h8v3h-8Z" fill="#fff" opacity=".48"/></>,
  },
  '/settings': {
    shape: 'M16 4h8l1.2 5 4 2.3 5-1.4 4 7-3.7 3.6v4l3.7 3.6-4 7-5-1.4-4 2.3L24 39h-8l-1.2-5-4-2.3-5 1.4-4-7 3.7-3.6v-4l-3.7-3.6 4-7 5 1.4 4-2.3Z',
    details: <><circle cx="20" cy="21" r="9" fill="#0b0e19" fillOpacity=".66"/><circle cx="20" cy="21" r="5.8" fill="#fff" fillOpacity=".85"/></>,
  },
  '/verification': {
    shape: 'M20 3 35 9v12c0 7-6.1 13-15 16C11.1 34 5 28 5 21V9Z',
    details: <path d="m12 20 6 6 11-12" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round"/>,
  },
  '/onboarding': {
    shape: 'M7 10a3 3 0 0 1 3-3h20a3 3 0 0 1 3 3v23a3 3 0 0 1-3 3H10a3 3 0 0 1-3-3Z',
    details: <><path d="m13 15 3 3 5-6m-8 13 3 3 5-6" stroke="#fff" fill="none" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/><path d="M23 16h5m-5 10h5" stroke="#fff" strokeWidth="2" strokeLinecap="round"/></>,
  },
};

function SpatialDestinationVector({path, size = 36, fallback: Fallback}) {
  const id = 'destination-spatial-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const ref = name => 'url(#' + id + '-' + name + ')';
  if (path === '/hospitals') return <HospitalSpatialGlyph size={size} legacy/>;
  const art = ART[path?.split('?')[0]];
  if (!art) return Fallback ? <Fallback size={size - 8} aria-hidden="true"/> : null;
  return (
    <svg data-spatial-destination-glyph={path} viewBox="0 0 42 42" width={size} height={size} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id+'-face'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="var(--spatial-face-highlight,color-mix(in srgb,currentColor 52%,white))"/>
          <stop offset=".46" stopColor="currentColor"/>
          <stop offset="1" stopColor="color-mix(in srgb,currentColor 70%,#152033)"/>
        </linearGradient>
        <linearGradient id={id+'-edge'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="color-mix(in srgb,currentColor 72%,#17243a)"/>
          <stop offset="1" stopColor="color-mix(in srgb,currentColor 30%,#17243a)"/>
        </linearGradient>
        <radialGradient id={id+'-shadow'}><stop stopColor="#000" stopOpacity=".22"/><stop offset="1" stopColor="#000" stopOpacity="0"/></radialGradient>
      </defs>
      <ellipse cx="21" cy="36.5" rx="17" ry="3.5" fill={ref('shadow')}/>
      <path d={art.shape} transform="translate(1.8 1.8)" fill={ref('edge')}/>
      <path d={art.shape} fill={ref('face')}/>
      {art.details}
    </svg>
  );
}

const DESTINATION_ASSETS = Object.freeze({
  clinic:'clinic','/hospitals':'hospital','/emergencies':'request','/ambulances':'ambulance-unknown',
  '/pricing':'pricing','/map':'map','/visits':'visit','/support-tickets':'support-ticket',
  '/analytics':'analytics','/settings':'settings-destination','/verification':'verification','/onboarding':'onboarding',
  '/doctors':'doctor','/users':'id-badge','/organizations':'organization','/wallet':'wallet',
  '/insurance':'insurance','/health-news':'news','/subscriptions':'subscription','/notifications':'notification',
});
export function SpatialDestinationGlyph({path,size=36,fallback:Fallback,legacy=false,assetOverride}) {
  if(path==='/hospitals') return <HospitalSpatialGlyph size={size} legacy={legacy}/>;
  const asset=assetOverride || DESTINATION_ASSETS[path?.split('?')[0]];
  return <IdentityArtwork name={asset} size={size} legacy={legacy} data-spatial-destination-glyph={path}
    fallback={<SpatialDestinationVector path={path} size={size} fallback={Fallback}/>}/>;
}
