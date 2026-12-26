import React, { useId } from 'react';
import { BadgeX } from 'lucide-react';

const SEAL = 'M12 1.5 Q13.4 1.5 15 3.3 Q17.4 2.7 19.1 4.5 Q20.9 6.2 20.3 8.6 Q22.5 10.3 22.5 12 Q22.5 13.7 20.3 15.4 Q20.9 17.8 19.1 19.5 Q17.4 21.3 15 20.7 Q13.4 22.5 12 22.5 Q10.6 22.5 9 20.7 Q6.6 21.3 4.9 19.5 Q3.1 17.8 3.7 15.4 Q1.5 13.7 1.5 12 Q1.5 10.3 3.7 8.6 Q3.1 6.2 4.9 4.5 Q6.6 2.7 9 3.3 Q10.6 1.5 12 1.5Z';
const CHECK = 'm7.9 11.95 2.65 2.65 5.55-5.55';

// A miniature sculpted credential, separate from operational availability.
export function HospitalVerificationBadge({ verified, className = 'h-4 w-4', decorative = false }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const semantics = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': verified ? 'Verified facility' : 'Not verified' };
  if (!verified) return <BadgeX {...semantics} className={className + ' shrink-0 text-muted-foreground/70'} />;
  return <svg viewBox="0 0 24 24" {...semantics} className={className + ' shrink-0 text-primary dark:text-secondary'} fill="none">
    <defs>
      <linearGradient id={id+'rim'} x1="3" y1="1" x2="20" y2="23" gradientUnits="userSpaceOnUse">
        <stop stopColor="#fff" stopOpacity=".58" /><stop offset=".47" stopColor="#fff" stopOpacity=".12" /><stop offset="1" stopColor="#000" stopOpacity=".50" />
      </linearGradient>
      <radialGradient id={id+'face'} cx="0" cy="0" r="1" gradientTransform="translate(8 5) rotate(60) scale(19)" gradientUnits="userSpaceOnUse">
        <stop stopColor="#fff" stopOpacity=".32" /><stop offset=".48" stopColor="#fff" stopOpacity=".04" /><stop offset="1" stopColor="#000" stopOpacity=".30" />
      </radialGradient>
      <linearGradient id={id+'check'} x1="8" y1="8" x2="15" y2="16" gradientUnits="userSpaceOnUse">
        <stop stopColor="#fff" /><stop offset="1" stopColor="#ffe5ec" />
      </linearGradient>
    </defs>
    <path d={SEAL} fill="currentColor" />
    <path d={SEAL} fill={'url(#'+id+'rim)'} />
    <path d={SEAL} transform="translate(12 12) scale(.89) translate(-12 -12)" fill="currentColor" />
    <path d={SEAL} transform="translate(12 12) scale(.89) translate(-12 -12)" fill={'url(#'+id+'face)'} />
    <path d={CHECK} transform="translate(0 .65)" stroke="#26000c" strokeOpacity=".5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
    <path d={CHECK} stroke={'url(#'+id+'check)'} strokeWidth="2.65" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}
