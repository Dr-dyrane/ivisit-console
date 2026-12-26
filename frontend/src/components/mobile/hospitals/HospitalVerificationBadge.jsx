import React from 'react';
import { BadgeX } from 'lucide-react';

// Credential identity, independent of the operational availability orb.
export function HospitalVerificationBadge({ verified, className = 'h-4 w-4', decorative = false }) {
  const semantics = decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': verified ? 'Verified facility' : 'Not verified' };
  if (!verified) return <BadgeX {...semantics} className={className + ' shrink-0 text-muted-foreground/70'} />;
  return <svg viewBox="0 0 24 24" {...semantics} className={className + ' shrink-0 text-primary dark:text-secondary'} fill="none">
    <path fill="currentColor" d="M12 1.5 Q13.4 1.5 15 3.3 Q17.4 2.7 19.1 4.5 Q20.9 6.2 20.3 8.6 Q22.5 10.3 22.5 12 Q22.5 13.7 20.3 15.4 Q20.9 17.8 19.1 19.5 Q17.4 21.3 15 20.7 Q13.4 22.5 12 22.5 Q10.6 22.5 9 20.7 Q6.6 21.3 4.9 19.5 Q3.1 17.8 3.7 15.4 Q1.5 13.7 1.5 12 Q1.5 10.3 3.7 8.6 Q3.1 6.2 4.9 4.5 Q6.6 2.7 9 3.3 Q10.6 1.5 12 1.5Z" />
    <path d="m7.9 11.95 2.65 2.65 5.55-5.55" stroke="white" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}
