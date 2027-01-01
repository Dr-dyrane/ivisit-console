import React, {useState} from 'react';

// Immutable asset names only; never build an image URL from untrusted record data.
export const IDENTITY_ARTWORK = Object.freeze(["ambulance-als", "ambulance-bls", "ambulance-cct", "ambulance-unknown", "analytics", "bed-icu", "bed-isolation", "bed-maternity", "bed-pediatric", "bed-private", "bed-standard", "bug-report", "cash", "clinic", "clinical-record", "crew", "doctor", "driver", "heart", "hospital", "id-badge", "idea", "infant", "insurance", "lab", "maintenance", "map", "membership", "news", "notification", "onboarding", "organization", "patient", "payment-card", "pricing", "private-room", "receipt", "request", "service-category", "settings-destination", "shift", "siren", "stethoscope", "subscription", "support-ticket", "verification", "visit", "wallet"]);
export const identityArtworkPath = name => IDENTITY_ARTWORK.includes(name) ? '/identity-v1/'+name+'.webp' : null;
export const canUseIdentityArtwork = (name,size,legacy=false) => !legacy && Number(size)>=32 && Boolean(identityArtworkPath(name));

// Art is decorative; the row's existing accessible label, status marker and controls own meaning.
// Preserve the canonical legacy glyph on small footprints or failed asset loads.
export function IdentityArtwork({name,size=38,className='',fallback=null,legacy=false,...attributes}) {
  const [failedName,setFailedName] = useState(null);
  if(!canUseIdentityArtwork(name,size,legacy) || failedName===name) return fallback;
  return <img {...attributes} data-identity-artwork={name} src={identityArtworkPath(name)}
    alt="" aria-hidden="true" draggable={false} width={size} height={size}
    className={className} style={{objectFit:'contain',flexShrink:0}}
    onError={()=>setFailedName(name)}/>;
}
