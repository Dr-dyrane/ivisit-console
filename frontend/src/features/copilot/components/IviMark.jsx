import React,{useId} from 'react';
import './iviHeroMotion.css';

// Ivi's own five-petal solid bloom. Vectors stay crisp at launcher and avatar
// sizes; no background tile, stroke, stock sparkle or idle animation.
export const IviMark=({size=24,className=''})=>{
  const id=useId().replace(/:/g,'');
  const petal='M31.7 34.5C25.6 32.7 15.8 28.9 12.4 21.5C8.7 13.4 14.9 5.1 23.1 5.9C32.6 6.8 39.1 15.3 38.1 23.1C37.5 28.1 34 32 31.7 34.5Z';
  const fold='M31.7 34.5C25.9 28.3 22.4 19.5 23.1 5.9C32.6 6.8 39.1 15.3 38.1 23.1C37.5 28.1 34 32 31.7 34.5Z';
  return <svg data-ivi-mark width={size} height={size} viewBox="0 0 64 64" fill="none" className={'shrink-0 '+className} aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={id+'a'} x1="10" y1="6" x2="37" y2="35" gradientUnits="userSpaceOnUse"><stop stopColor="#FFD0B9"/><stop offset=".42" stopColor="#FA8D94"/><stop offset="1" stopColor="#E65F84"/></linearGradient>
      <linearGradient id={id+'b'} x1="34" y1="12" x2="23" y2="34" gradientUnits="userSpaceOnUse"><stop stopColor="#FAA1B1"/><stop offset="1" stopColor="#D75B85"/></linearGradient>
      <radialGradient id={id+'c'}><stop stopColor="#FFE5CB" stopOpacity=".94"/><stop offset=".44" stopColor="#FFAA91" stopOpacity=".82"/><stop offset="1" stopColor="#F17B98" stopOpacity="0"/></radialGradient>
    </defs>
    {[0,72,144,216,288].map(angle=><g key={angle} transform={'rotate('+angle+' 32 32)'}><path d={petal} fill={'url(#'+id+'a)'}/><path d={fold} fill={'url(#'+id+'b)'} opacity=".72"/></g>)}
    <circle cx="32" cy="32" r="10" fill={'url(#'+id+'c)'}/>
  </svg>;
};
