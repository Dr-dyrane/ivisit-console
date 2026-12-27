// Scope identity is a client-side invalidation key, not an authorization grant.
// The existing authenticated receivers/RLS remain the authority.
export const getOperationalReadScope = (user, profile) => JSON.stringify([
  user?.id ?? null,
  profile?.id ?? null,
  profile?.role ?? null,
  profile?.provider_type ?? null,
  profile?.organization_id ?? null,
  profile?.hospital_id ?? null,
  Array.isArray(profile?.hospital_ids) ? [...profile.hospital_ids].sort() : null,
]);
