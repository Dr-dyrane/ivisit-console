import React, { useId } from 'react';
import { SpatialDestinationGlyph } from './SpatialDestinationGlyph';

// Identity art, not action affordance. Real photos, person initials and status
// badges belong to the caller and must never be supplanted by this decoration.
const established = { request:'/emergencies', ambulance:'/ambulances', pricing:'/pricing', visit:'/visits', approval:'/verification', support:'/support-tickets' };
const art = {
  organization: {shape:'M5 13 18 5 34 12v25H5Z', detail:<><path d="M10 15h8v7h-8zm12 0h8v7h-8zM10 25h8v7h-8zm12 0h8v7h-8z" fill="#fff" opacity=".85"/><path d="M18 29h5v8h-5z" fill="#101827" opacity=".6"/></>},
  insurance: {shape:'M20 4 35 10v11c0 7-6 13-15 16C11 34 5 28 5 21V10Z', detail:<><path d="M17 12h6v6h6v6h-6v6h-6v-6h-6v-6h6Z" fill="var(--spatial-glyph-detail-ink, #fff)" opacity=".94"/></>},
  news: {shape:'M7 5h25a3 3 0 0 1 3 3v28H8a3 3 0 0 1-3-3V8a3 3 0 0 1 2-3Z',detail:<><rect x="10" y="10" width="20" height="9" rx="2" fill="#fff" opacity=".93"/><path d="M11 24h17M11 29h17" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"/></>},
  subscriber:{shape:'M5 9h30a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V12a3 3 0 0 1 3-3Z',detail:<path d="m5 12 15 12 15-12" fill="none" stroke="var(--spatial-glyph-detail-ink, #fff)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"/>},
  wallet:{shape:'M7 9h27a3 3 0 0 1 3 3v21a3 3 0 0 1-3 3H7a4 4 0 0 1-4-4V13a4 4 0 0 1 4-4Z',detail:<><rect x="22" y="19" width="16" height="10" rx="3" fill="#fff" opacity=".86"/><circle cx="27" cy="24" r="2" fill="currentColor"/><path d="M8 13h24" stroke="#fff" strokeOpacity=".66" strokeWidth="2" strokeLinecap="round"/></>},
  payment:{shape:'M5 8h30a3 3 0 0 1 3 3v19a3 3 0 0 1-3 3H5a3 3 0 0 1-3-3V11a3 3 0 0 1 3-3Z',detail:<><path d="M4 15h32" stroke="#fff" strokeOpacity=".8" strokeWidth="4"/><rect x="8" y="22" width="9" height="5" rx="2" fill="#fff" opacity=".9"/></>},
};
export function SpatialRecordGlyph({kind, icon:Icon, size=38, className=''}) {
  const id='spatial-record-'+useId().replace(/[^a-zA-Z0-9_-]/g,'');
  const ref=name=>'url(#'+id+'-'+name+')';
  // When the domain already provides a semantic category symbol, retain its
  // shape instead of substituting one generic destination for every category.
  const categoryIdentity = Boolean(Icon) && ['request','pricing','support','news','subscriber','organization'].includes(kind);
  if (established[kind] && !categoryIdentity) return <span data-spatial-record-glyph={kind} className={className}><SpatialDestinationGlyph path={established[kind]} size={size} fallback={Icon}/></span>;
  const object=categoryIdentity ? null : art[kind];
  return <svg data-spatial-record-glyph={kind} width={size} height={size} viewBox="0 0 42 42" className={className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+'-face'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="color-mix(in srgb,currentColor 72%,hsl(var(--foreground)) 28%)"/><stop offset=".46" stopColor="currentColor"/><stop offset="1" stopColor="color-mix(in srgb,currentColor 50%,hsl(var(--primary)) 50%)"/></linearGradient>
      <linearGradient id={id+'-edge'} x1="0" y1="0" x2="1" y2="1"><stop stopColor="color-mix(in srgb,currentColor 65%,hsl(var(--background)) 35%)"/><stop offset="1" stopColor="color-mix(in srgb,currentColor 30%,hsl(var(--background)) 70%)"/></linearGradient>
      <radialGradient id={id+'-shadow'}><stop stopColor="#000" stopOpacity=".2"/><stop offset="1" stopColor="#000" stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="21" cy="36.5" rx="17" ry="3.5" fill={ref('shadow')}/>
    {object ? <><path d={object.shape} transform="translate(1.8 1.8)" fill={ref('edge')}/><path d={object.shape} fill={ref('face')}/>{object.detail}</> : Icon ? <><g opacity=".82" transform="translate(8 8)"><Icon size={27} stroke={ref('edge')} strokeWidth={2.6}/></g><g transform="translate(6.5 5.5)"><Icon size={27} stroke={ref('face')} strokeWidth={2.6}/></g></> : null}
  </svg>;
}
