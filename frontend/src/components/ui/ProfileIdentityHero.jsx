import React from 'react';
import { Avatar, AvatarImage, AvatarFallback } from './avatar';

/** Canonical profile identity: a real profile photo, or the shared orb fallback. */
export const ProfileIdentityHero = ({ name, avatar, initials, eyebrow, statusPill, identityArtwork, centered = false }) => (
  <div data-profile-identity className={centered ? "record-overview-identity flex flex-col items-center gap-2 text-center px-2 py-1" : "flex items-center gap-4 px-2 py-2"}>
    {!avatar && identityArtwork ? <div className={centered ? "record-overview-avatar flex h-24 w-24 shrink-0 items-center justify-center text-2xl" : "flex h-16 w-16 shrink-0 items-center justify-center text-lg"}>{identityArtwork}</div> : <Avatar className={centered ? "record-overview-avatar h-24 w-24 shrink-0 text-2xl" : "h-16 w-16 shrink-0 text-lg"}>
      {avatar && <AvatarImage src={avatar} alt={name || 'Profile photo'}/>}
      <AvatarFallback>{initials || 'U'}</AvatarFallback>
    </Avatar>}
    <div className={centered ? "record-overview-identity-body min-w-0 w-full" : "min-w-0 flex-1"}>
      {eyebrow && <p className="eyebrow">{eyebrow}</p>}
      <h3 className="break-words text-xl font-semibold leading-tight text-foreground">{name}</h3>
      {statusPill && <span className={`mt-2 inline-flex rounded-pill px-2.5 py-1 text-[11px] font-semibold ${statusPill.className || ''}`}>{statusPill.label}</span>}
    </div>
  </div>
);
