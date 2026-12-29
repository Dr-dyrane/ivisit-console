import data from './lagosCorridor.json';

export const DEMO_MAP_SNAPSHOT = data.timestamp;
export const DEMO_MAP_ROADS = data.roads;
export const DEMO_MAP_LAND_USE = data.other;
export const DEMO_MAP_EXTENT = data.extent;

// The same geographic viewport positions markers, routes and OSM geometry.
// Keep the fixed public test corridor in view; no operator position is used.
export function getDemoOsmBounds(width, height) {
  const ratio = Math.min(3, Math.max(.36, width / Math.max(height, 1)));
  // The geographic destination must clear the native desktop details island
  // (14px gutter + max 382px width) with a usable marker radius and focus ring.
  const wide=width>=1024;
  const targetX=wide?428/width:0;
  const routeEast=Math.max(...data.replay.path.map(([,lng])=>lng));
  const destinationLng=data.replay.facility[1];
  const fittedLngSpan=wide?(routeEast-destinationLng)/(.94-targetX):0;
  const latSpan = Math.max(.023, .022 / ratio, fittedLngSpan*.994/ratio);
  const lngSpan = latSpan * ratio / .994;
  const lng=wide?Math.min(3.3875,destinationLng+(.5-targetX)*lngSpan):3.3875;
  return { minLat:6.518-latSpan/2, maxLat:6.518+latSpan/2,
    minLng:lng-lngSpan/2, maxLng:lng+lngSpan/2 };
}

export function getMappedDemoRide(destination) {
  if (!destination
    || Math.abs(destination.lat-data.replay.facility[0])>.00001
    || Math.abs(destination.lng-data.replay.facility[1])>.00001) return null;
  return data.replay.path.map(([lat,lng])=>({lat,lng}));
}

export function supportsMappedDemoCorridor({demo,privateView,replay,focus,selection,facilityId}) {
  if (!demo||privateView||!replay?.mappedRoad||!focus) return false;
  const {south,west,north,east}=DEMO_MAP_EXTENT;
  if (!(focus.lat>=south&&focus.lat<=north&&focus.lng>=west&&focus.lng<=east)) return false;
  if (!selection) return true;
  const id=selection.data?.id;
  return Boolean(id&&(selection.type==='emergency'&&id===replay.requestId
    ||selection.type==='ambulance'&&id===replay.unitId
    ||selection.type==='hospital'&&id===facilityId));
}
