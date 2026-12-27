// iVisit App FullScreenEmergencyMap: the map remains full-size; camera framing
// uses the unobscured area. Selection/route fits are intentional, not rerenders.
import {getRadiusBounds, toMapPoint} from '../mapViewModel';
export const MAP_FRAME_EDGE = 24;
export const getMapFramePadding = (element) => {
  const box = element.getBoundingClientRect();
  const root = element.closest('.app-map-mobile, .app-map-desktop');
  const island = root?.querySelector('[data-app-map-sheet], .app-map-island-desktop');
  const overlay = island?.getBoundingClientRect();
  const compact = Boolean(root?.classList.contains('app-map-mobile'));
  const top = compact ? 66 : 24;
  const bottom = compact && overlay ? Math.min(box.height - top - 100, Math.max(24, box.bottom - overlay.top + 12)) : 24;
  const left = !compact && overlay ? Math.min(box.width - 180, Math.max(24, overlay.right - box.left + 20)) : 24;
  return {top,bottom:Math.max(24,bottom),left:Math.max(24,left),right:24};
};
const around = (center, delta = .02) => ({south:center.lat-delta/2,north:center.lat+delta/2,west:center.lng-delta/2,east:center.lng+delta/2});
export const getCameraBounds = ({center,radiusKm,selection,routes=[],points=[]}) => {
  const selected = toMapPoint(selection?.data);
  const routePoints = routes.flatMap(route => route.positions || []).map(([lat,lng])=>toMapPoint({lat,lng})).filter(Boolean);
  const visible = (routePoints.length ? [...routePoints, ...(selected?[selected]:[])] : selected ? [selected] : points.map(toMapPoint).filter(Boolean));
  if (!visible.length) return getRadiusBounds(center,radiusKm);
  const lats=visible.map(p=>p.lat), lngs=visible.map(p=>p.lng);
  const midpoint={lat:(Math.min(...lats)+Math.max(...lats))/2,lng:(Math.min(...lngs)+Math.max(...lngs))/2};
  const minimum=around(midpoint);
  const latExtra=(Math.max(...lats)-Math.min(...lats))*.12, lngExtra=(Math.max(...lngs)-Math.min(...lngs))*.12;
  return {south:Math.min(minimum.south,Math.min(...lats)-latExtra),north:Math.max(minimum.north,Math.max(...lats)+latExtra),
    west:Math.min(minimum.west,Math.min(...lngs)-lngExtra),east:Math.max(minimum.east,Math.max(...lngs)+lngExtra)};
};
export const cameraSelectionKey = (selection,routes=[]) => selection ? `${selection.type}:${selection.data?.id}` : routes.map(r=>r.id).join('|') || 'overview';
export const prefersReducedMapMotion=()=>typeof window!=='undefined'&&window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
