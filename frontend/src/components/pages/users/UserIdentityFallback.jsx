import React from 'react';
import { IdentityArtwork } from '../../console/IdentityArtwork';
import { Avatar, AvatarFallback } from '../../ui/avatar';

// Decorative subject artwork only. Never infer a clinician or driver from a
// display name, a facility assignment, or an unknown provider subtype.
export function getUserIdentityArtwork(user) {
  const role = String(user?.role || '').trim().toLowerCase();
  const type = String(user?.provider_type || '').trim().toLowerCase();
  if (role === 'patient') return 'patient';
  if (role === 'provider' && ['doctor','physician'].includes(type)) return 'doctor';
  if (role === 'provider' && ['driver','ambulance_driver'].includes(type)) return 'driver';
  return 'id-badge';
}

// Existing initials remain the fallback if the local artwork cannot render.
// Callers retain the actual photo and its ordinary photo-error fallback.
export function UserIdentityFallback({user, initials, size=38}) {
  return <IdentityArtwork name={getUserIdentityArtwork(user)} size={size}
    fallback={<Avatar className="h-full w-full" aria-hidden="true"><AvatarFallback>{initials || 'U'}</AvatarFallback></Avatar>}/>;
}
