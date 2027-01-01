import React, { useId } from 'react';
import '../../console/spatialGlyphMaterial.css';
import {IdentityArtwork} from '../../console/IdentityArtwork';

// Single sculpted facility silhouette. All color is inherited from the established
// availability identity; the separate status marker still says what the state means.
// No background plate, animation or border. Upper-left illumination, solid depth.
function HospitalVectorGlyph({ size = 38, className = '' }) {
  const id = 'hospital-spatial-' + useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const ref = name => 'url(#' + id + '-' + name + ')';
  return (
    <svg data-hospital-spatial-glyph viewBox="0 0 40 40" width={size} height={size}
      className={className} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id+'-face'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="var(--spatial-face-highlight,color-mix(in srgb, currentColor 42%, white))"/>
          <stop offset=".48" stopColor="currentColor"/>
          <stop offset="1" stopColor="color-mix(in srgb, currentColor 78%, #111827)"/>
        </linearGradient>
        <linearGradient id={id+'-side'} x1="0" y1="0" x2=".7" y2="1">
          <stop stopColor="color-mix(in srgb, currentColor 72%, #111827)"/>
          <stop offset="1" stopColor="color-mix(in srgb, currentColor 35%, #111827)"/>
        </linearGradient>
        <linearGradient id={id+'-top'} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="var(--spatial-roof-highlight,color-mix(in srgb, currentColor 28%, white))"/>
          <stop offset="1" stopColor="var(--spatial-roof-mid,color-mix(in srgb, currentColor 75%, white))"/>
        </linearGradient>
        <radialGradient id={id+'-shadow'}>
          <stop stopColor="#000" stopOpacity=".23"/>
          <stop offset="1" stopColor="#000" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <ellipse cx="20" cy="34.5" rx="17" ry="4.2" fill={ref('shadow')}/>
      <path d="M6 16 12 12 30 15 35 19v12l-6 4-23-4Z" fill={ref('side')}/>
      <path d="M6 16 12 12 30 15 23 19Z" fill={ref('top')}/>
      <path d="M6 16 23 19v15l-15-3q-2-.4-2-2Z" fill={ref('face')}/>
      <path d="M13 9 20 4 30 7.5v23l-7 4-10-2Z" fill={ref('side')}/>
      <path d="M13 9 20 4 30 7.5 23 12Z" fill={ref('top')}/>
      <path d="M13 9 23 12v23l-10-2.4Z" fill={ref('face')}/>
      <path d="M16.6 13.6 19.8 14.4V18l3 .7v3l-3-.7v3.6l-3.2-.8v-3.6l-3-.7v-3l3 .7Z" fill="#fff" fillOpacity=".97"/>
      <path d="M16.4 27.2 20 28.1v6.1l-3.6-.9Z" fill="#0b0e19" fillOpacity=".55"/>
      <path d="m8 21 3 .7v3.2l-3-.7Zm0 5 3 .7v3.2l-3-.7Z" fill="white" fillOpacity=".68"/>
      <path d="m26 19 2.4-1.4v3.4L26 22.4Zm0 5.5 2.4-1.4v3.4L26 27.9Zm5.4-1.4 2.2-1.4v3.4l-2.2 1.4Z" fill="#f8fafc" fillOpacity=".56"/>
    </svg>
  );
}

export function HospitalSpatialGlyph({size=38,className='',legacy=false}) {
  return <IdentityArtwork name="hospital" size={size} className={className} legacy={legacy}
    data-hospital-spatial-glyph="true" fallback={<HospitalVectorGlyph size={size} className={className}/>}/>;
}
