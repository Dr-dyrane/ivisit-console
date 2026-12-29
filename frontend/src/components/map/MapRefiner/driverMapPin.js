export const DRIVER_MAP_PIN_EVENT = 'ivisit-driver-map-pin';
export function readDriverMapPoint(view) {
  const {lat, lng} = view?.center || {};
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90) return null;
  return {lat, lng: ((lng + 180) % 360 + 360) % 360 - 180};
}

export function requestDriverMapPin(element, action, center) {
  if (!element) return null;
  let result = null;
  element.dispatchEvent(new CustomEvent(DRIVER_MAP_PIN_EVENT, {
    bubbles: true,
    detail: {origin: element, action, center, complete: value => {result = value;}},
  }));
  return result;
}
