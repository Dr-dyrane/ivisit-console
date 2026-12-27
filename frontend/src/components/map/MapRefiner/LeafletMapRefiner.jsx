import {useMap} from 'react-leaflet';
import {MAP_VIEW_RADIUS_KM} from '../mapViewModel';
import {useAppCameraIntent} from './useAppCameraIntent';
import {prefersReducedMapMotion} from './appMapCamera';
export const LeafletMapRefiner=({focusLocation,radiusKm=MAP_VIEW_RADIUS_KM,selection,routes,points})=>{
 const map=useMap();
 useAppCameraIntent({
  element:map.getContainer(),focusLocation,radiusKm,selection,routes,points,
  fit:(bounds,padding)=>map.fitBounds([[bounds.south,bounds.west],[bounds.north,bounds.east]],{
    paddingTopLeft:[padding.left,padding.top],paddingBottomRight:[padding.right,padding.bottom],maxZoom:16,animate:!prefersReducedMapMotion(),duration:.55}),
  pan:(point,padding)=>{
    const pixel=map.project([point.lat,point.lng]).add([(padding.right-padding.left)/2,(padding.bottom-padding.top)/2]);
    map.panTo(map.unproject(pixel),{animate:!prefersReducedMapMotion(),duration:.55});
  },
  subscribeManual:callback=>{
    const el=map.getContainer();map.on('dragstart',callback);el.addEventListener('wheel',callback,{passive:true});el.addEventListener('touchmove',callback,{passive:true});
    return ()=>{map.off('dragstart',callback);el.removeEventListener('wheel',callback);el.removeEventListener('touchmove',callback);};
  }
 });return null;
};
