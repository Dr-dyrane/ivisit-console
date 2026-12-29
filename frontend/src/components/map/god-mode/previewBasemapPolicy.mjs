// Preview-only policy. Keep replay eligibility and network permission separate.
export function selectPreviewBasemap({
  loopback = false, synthetic = false, optIn = false,
  hasBrowserKey = false, provider = 'google', privateView = false,
} = {}) {
  if (privateView) return 'private';
  if (!loopback || !synthetic || !optIn || !hasBrowserKey) return 'limited';
  // Do not replace a failed Google load with a second external provider.
  return provider === 'google' ? 'google' : 'limited';
}
