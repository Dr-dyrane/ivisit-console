import { decodePostGISGeometry } from '../../utils/locationUtils';

export const DEFAULT_MAP_CENTER = Object.freeze({ lat: 6.5244, lng: 3.3792 });
export const MAP_VIEW_RADIUS_KM = 5;

const TERMINAL_REQUEST_STATUSES = new Set(['completed', 'cancelled', 'canceled']);

const asCoordinate = (value) => {
  if (value == null || typeof value === "boolean" || (typeof value === "string" && !value.trim())) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
};

export const toMapPoint = (value) => {
  if (!value) return null;
  const lat = asCoordinate(value.lat ?? value.latitude);
  const lng = asCoordinate(value.lng ?? value.longitude);
  if (lat === null || lng === null || Math.abs(lat) > 90 || Math.abs(lng) > 180) return null;
  return { lat, lng };
};

export const resolveMapEntityLocation = (item) => {
  if (!item) return null;

  for (const field of ['patient_location', 'pickup_location', 'location']) {
    const decoded = decodePostGISGeometry(item[field]);
    const point = toMapPoint(decoded);
    if (point) return { ...item, ...point, isSimulated: false };
  }

  const point = toMapPoint(item);
  return point ? { ...item, ...point, isSimulated: false } : null;
};

export const distanceKm = (origin, destination) => {
  const from = toMapPoint(origin);
  const to = toMapPoint(destination);
  if (!from || !to) return null;

  const radians = (degrees) => (degrees * Math.PI) / 180;
  const earthRadiusKm = 6371;
  const latitudeDelta = radians(to.lat - from.lat);
  const longitudeDelta = radians(to.lng - from.lng);
  const fromLatitude = radians(from.lat);
  const toLatitude = radians(to.lat);
  const haversine = (
    Math.sin(latitudeDelta / 2) ** 2
    + Math.cos(fromLatitude) * Math.cos(toLatitude) * Math.sin(longitudeDelta / 2) ** 2
  );

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
};

export const isWithinMapRadius = (point, center, radiusKm = MAP_VIEW_RADIUS_KM) => {
  const distance = distanceKm(center, point);
  return distance !== null && distance <= radiusKm;
};

export const filterMapEntitiesByRadius = (
  items = [],
  center,
  radiusKm = MAP_VIEW_RADIUS_KM,
) => items.filter((item) => isWithinMapRadius(item, center, radiusKm));

const firstPoint = (items = []) => items.find((item) => toMapPoint(item)) || null;

export const getMapFocus = ({
  userLocation,
  assignedEmergency,
  selectedMarker,
  emergencies = [],
  hospitals = [],
  ambulances = [],
} = {}) => {
  const candidates = [
    { source: 'user', value: userLocation },
    { source: 'assignment', value: assignedEmergency },
    { source: 'selection', value: selectedMarker?.data },
    { source: 'request', value: firstPoint(emergencies) },
    { source: 'hospital', value: firstPoint(hospitals) },
    { source: 'ambulance', value: firstPoint(ambulances) },
  ];

  for (const candidate of candidates) {
    const coordinates = toMapPoint(candidate.value);
    if (coordinates) return { coordinates, source: candidate.source };
  }

  return { coordinates: DEFAULT_MAP_CENTER, source: 'default' };
};

export const getMapLensSummary = ({
  center,
  radiusKm = MAP_VIEW_RADIUS_KM,
  emergencies = [],
  hospitals = [],
  ambulances = [],
  showLayers = {},
  sourceState = {},
} = {}) => {
  const countShown = (key, records) => {
    if (showLayers[key] === false) return 'Hidden';
    if (sourceState[key]?.ready === false) return 'N/A';
    return filterMapEntitiesByRadius(records, center, radiusKm).length;
  };
  return {
    radiusKm,
    requests: countShown('emergencies', emergencies),
    hospitals: countShown('hospitals', hospitals),
    ambulances: countShown('ambulances', ambulances),
  };
};

export const getRadiusBounds = (center, radiusKm = MAP_VIEW_RADIUS_KM) => {
  const point = toMapPoint(center) || DEFAULT_MAP_CENTER;
  const latitudeDelta = radiusKm / 111.32;
  const longitudeScale = Math.max(Math.cos((point.lat * Math.PI) / 180), 0.1);
  const longitudeDelta = radiusKm / (111.32 * longitudeScale);

  return {
    south: point.lat - latitudeDelta,
    west: point.lng - longitudeDelta,
    north: point.lat + latitudeDelta,
    east: point.lng + longitudeDelta,
  };
};

// An explicit assigned vehicle wins; a missing ID must never match a missing ID.
export const matchesAssignedUnit = (request, unit) => Boolean(
  request && unit && (request.ambulance_id
    ? unit.id === request.ambulance_id
    : request.responder_id && [unit.profile_id, unit.driver_id].includes(request.responder_id))
);

export const getRequestTracking = (request, now = Date.now()) => {
  const point = toMapPoint(decodePostGISGeometry(request?.responder_location));
  const received = Date.parse(request?.responder_location_received_at);
  const lease = Date.parse(request?.responder_telemetry_lease_expires_at);
  if (!point) return {point:null, state:'missing', label:'No signal'};
  // App-owned selector contract (stores/emergencyTripSelectors.js): 30s
  // fallback freshness, 120s loss; explicit lease takes precedence.
  const active = ['accepted','in_progress','arrived'].includes(String(request?.status||'').toLowerCase());
  if (!active || !Number.isFinite(received) || received > now) return {point,state:'last_known',label:'Last known'};
  const age=now-received;
  if (age > 120000) return {point,state:'lost',label:'Signal lost'};
  if (Number.isFinite(lease)?lease<=now:age>30000) return {point,state:'delayed',label:'Signal delayed'};
  return {point,state:'live',label:'Live signal'};
};

// Project request-owned telemetry only onto its exact authorized assigned unit.
export const projectRequestUnit = (request, unit) => {
  if (!matchesAssignedUnit(request, unit)) return unit;
  const tracking = getRequestTracking(request);
  if (!tracking.point) return unit;
  return {...unit, ...tracking.point, heading:request.responder_heading ?? unit.heading};
};

export const buildRoutePreview = ({
  emergency,
  ambulances = [],
  hospitals = [],
  color,
} = {}) => {
  const status = String(emergency?.status || '').toLowerCase();
  const patient = toMapPoint(decodePostGISGeometry(emergency?.patient_location))
    || toMapPoint(decodePostGISGeometry(emergency?.pickup_location))
    || toMapPoint(emergency);
  const id = emergency?.id || emergency?.request_id;
  if (!id || !patient || emergency?.service_type !== 'ambulance' || TERMINAL_REQUEST_STATUSES.has(status)) return [];

  const routes = [];
  const ambulance = ambulances.find(item => matchesAssignedUnit(emergency, item));
  const requestPoint = getRequestTracking(emergency).point;
  // Don't borrow a vehicle position from another active call.
  const ambulancePoint = requestPoint || (ambulance && (!ambulance.current_call || ambulance.current_call === id) ? toMapPoint(ambulance) : null);
  const hospital = emergency.hospital_id ? hospitals.find(item => item?.id === emergency.hospital_id) : null;
  const hospitalPoint = toMapPoint(decodePostGISGeometry(emergency.destination_location)) || toMapPoint(hospital);
  const transporting = Boolean(emergency.patient_acknowledged_arrival_at);
  if (ambulancePoint && !transporting) {
    routes.push({
      id: `route-amb-${id}`,
      positions: [[ambulancePoint.lat, ambulancePoint.lng], [patient.lat, patient.lng]],
      color, dashed: true, kind: 'pickup',
    });
  }
  // After patient acknowledgment the current responder coordinate starts the destination leg.
  const origin = transporting ? ambulancePoint : patient;
  if (origin && hospitalPoint) {
    routes.push({
      id: `route-hosp-${id}`,
      positions: [[origin.lat, origin.lng], [hospitalPoint.lat, hospitalPoint.lng]],
      color, dashed: !transporting, kind: 'destination',
    });
  }
  return routes;
};
