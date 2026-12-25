import React from 'react';
import { Avatar, AvatarImage, AvatarFallback } from './avatar';

/** Canonical profile identity: a real profile photo, or the shared orb fallback. */
export const ProfileIdentityHero = ({ name, avatar, initials, eyebrow, statusPill }) => (
  <div data-profile-identity className="flex items-center gap-4 px-2 py-2">
    <Avatar className="h-16 w-16 shrink-0 text-lg">
      {avatar && <AvatarImage src={avatar} alt={name || 'Profile photo'}/>}
      <AvatarFallback>{initials || 'U'}</AvatarFallback>
    </Avatar>
    <div className="min-w-0 flex-1">
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h3 className="break-words text-xl font-semibold leading-tight text-foreground">{name}</h3>
      {statusPill && <span className={`mt-2 inline-flex rounded-pill px-2.5 py-1 text-[11px] font-semibold ${statusPill.className || ''}`}>{statusPill.label}</span>}
    </div>
  </div>
);
