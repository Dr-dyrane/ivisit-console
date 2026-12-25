import { useReverseGeocode } from './useReverseGeocode';

// Preserve stored addresses. Coordinates remain routing evidence, not prose.
export const getStoredLocationLabel = label => {
  if (typeof label !== 'string' || !label.trim()) return null;
  const clean=label.trim();
  if (/^(?:GPS Coordinates|Location shared|Location unavailable|POINT\s*\(|0101[\da-f]+$)/i.test(clean)
      || /^[-+]?\d+(?:\.\d+)?\s*,\s*[-+]?\d+(?:\.\d+)?$/.test(clean)) return null;
  return clean;
};

export const useReadableLocation = display => {
  const stored=getStoredLocationLabel(display?.label);
  const coords=display?.coordinates || null;
  const {place,status}=useReverseGeocode(stored ? null : coords);
  return stored || place?.formattedAddress || place?.shortLabel
    || (coords ? status==='loading' ? 'Finding address…' : 'Pinned location · View on map' : 'Location not available');
};
