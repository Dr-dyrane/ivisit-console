import React, {useId} from 'react';
import {IviMark} from '../../../features/copilot/components/IviMark';
import './setupHost.css';

// Decorative role cues only. Eligibility, progress and saved state come from
// OrganizationSetupCard, including the distinction between pending and done.
export function SetupHost({task}) {
  const id = useId().replace(/:/g, '');
  const crew = task === 'fleet';
  const clinical = ['beds', 'team', 'services', 'availability'].includes(task);
  const uniform = crew ? '#19776E' : clinical ? '#2479AD' : '#785294';
  return (
    <div className="setup-host" aria-hidden="true">
      <IviMark size={94}/>
      {task && <svg viewBox="0 0 80 88" width="62" height="69" focusable="false">
        <defs>
          <linearGradient id={id+'coat'} x1="0" x2="1" y1="0" y2="1">
            <stop stopColor={uniform}/><stop offset="1" stopColor="#152442"/>
          </linearGradient>
          <linearGradient id={id+'face'} x1="0" x2=".8" y1="0" y2="1">
            <stop stopColor="#FAB783"/><stop offset="1" stopColor="#B96249"/>
          </linearGradient>
        </defs>
        <path d="M16 51Q8 17 39 14Q70 15 62 54Z" fill="#31243B"/>
        {!crew && <circle cx="53" cy="16" r="13" fill="#39283D"/>}
        <path d="M5 74Q9 52 38 52Q68 52 74 74Q74 86 40 86Q4 86 5 74Z" fill={'url(#'+id+'coat)'}/>
        <path d="M30 46V55L39 64L48 55V46" fill="#A55743"/>
        <path d="M19 32Q33 31 41 21Q48 32 58 34V38A19.5 19.5 0 0 1 19 38Z" fill={'url(#'+id+'face)'}/>
        <g fill="#382330"><ellipse cx="29" cy="38" rx="2" ry="2.5"/><ellipse cx="44" cy="38" rx="2" ry="2.5"/></g>
        <path d="M32 46Q37 50 42 46" stroke="#632F34" strokeWidth="2" strokeLinecap="round" fill="none"/>
        {crew && <path d="M16 27Q19 6 43 7Q61 7 63 30L11 31Q5 29 16 27Z" fill={uniform}/>}
        <path d="M26 54L39 64L51 54L39 74Z" fill="#FFF" opacity=".83"/>
        {clinical || crew ? <path d="M55 63v12m-6-6h12" stroke="white" strokeWidth="4"/> :
          <g transform="rotate(9 56 71)"><rect x="48" y="65" width="17" height="12" rx="3" fill="#F5EBFF"/><circle cx="53" cy="71" r="3" fill="#8566AA"/><path d="M58 70h5m-5 3h4" stroke="#8566AA"/></g>}
      </svg>}
    </div>
  );
}
