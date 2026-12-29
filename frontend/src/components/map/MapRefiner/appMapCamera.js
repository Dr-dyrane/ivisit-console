// iVisit App FullScreenEmergencyMap: the map remains full-size; camera framing
// uses the unobscured area. Selection/route fits are intentional, not rerenders.
import {getRadiusBounds, toMapPoint} from '../mapViewModel';
export const MAP_FRAME_EDGE = 24;
export const MAP_FRAME_OVERLAYS = '[data-app-map-sheet], .app-map-island-desktop, [data-map-ride-island]';
export const getMapFramePadding = (element) => {
  const box = element.getBoundingClientRect();
  const root = element.closest('.app-map-mobile, .app-map-desktop');
  const compact = Boolean(root?.classList.contains('app-map-mobile'));
  const topDocked=compact&&Boolean(root?.closest?.('.standalone-map[data-map-sheet-edge=top]'));
  // The visible map is the space outside ALL overlapping islands. Layout
  // dimensions change after selection, accordion disclosure and sheet snaps.
  const overlays = Array.from(root?.querySelectorAll(MAP_FRAME_OVERLAYS) || [])
    .map(node=>{
      const rect=node.getBoundingClientRect();
      // Bottom islands move during their entrance spring; frame the final
      // layout, not the temporary transformed position.
      const rideIsland=node.hasAttribute?.('data-map-ride-island');
      const topIsland=compact&&rideIsland&&!topDocked;
      const bottomIsland=rideIsland&&topDocked;
      if(compact&&node.nodeType===1&&node.offsetHeight&&!rideIsland){
        if(topDocked){
          const top=root.getBoundingClientRect().top+(parseFloat(getComputedStyle(node).top)||0);
          return {left:rect.left,right:rect.right,width:rect.width,height:node.offsetHeight,top,bottom:top+node.offsetHeight};
        }
        const inset=parseFloat(getComputedStyle(node).bottom)||0;
        const hostBottom=root.getBoundingClientRect().bottom;
        return {left:rect.left,right:rect.right,width:rect.width,height:node.offsetHeight,top:hostBottom-inset-node.offsetHeight,bottom:hostBottom-inset};
      }
      return {...rect, left:rect.left,right:rect.right,top:rect.top,bottom:rect.bottom,width:rect.width,height:rect.height,bottomIsland,topIsland,rideIsland};
    })
    .filter(rect=>rect.width>0 && rect.height>0 && rect.right>box.left &&
      rect.left<box.right && rect.bottom>box.top && rect.top<box.bottom);
  if(topDocked){
    const bottom=Math.max(78,...overlays.filter(rect=>rect.bottomIsland).map(rect=>box.bottom-rect.top+20)),top=Math.max(66,...overlays.filter(rect=>!rect.bottomIsland).map(rect=>rect.bottom-box.top+20));
    return {top:Math.min(top,Math.max(66,box.height-bottom-40)),bottom,left:24,right:24};
  }
  const top = Math.max(compact ? 66 : 24,...overlays.filter(rect=>rect.topIsland).map(rect=>rect.bottom-box.top+20));
  const bottom = Math.max(24,...overlays.filter(rect=>!rect.topIsland&&(compact||rect.bottomIsland)).map(rect=>box.bottom-rect.top+20));
  const left = !compact ? Math.max(24,...overlays.map(rect=>rect.right-box.left+20)) : 24;
  // Preserve an actual usable map region even on the shortest supported phone.
  return {top,bottom:Math.min(Math.max(24,box.height-top-40),bottom),
    left:Math.min(Math.max(24,box.width-64),left),right:24};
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
