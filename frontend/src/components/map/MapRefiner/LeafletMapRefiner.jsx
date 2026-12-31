import {useEffect} from 'react';
import {createProviderLabelLayout} from '../MarkerIcons/providerLabelLayout';
import {useMap} from 'react-leaflet';
import {MAP_VIEW_RADIUS_KM} from '../mapViewModel';
import {useAppCameraIntent} from './useAppCameraIntent';
import {prefersReducedMapMotion} from './appMapCamera';
// React-Leaflet's parent removes the map pane before child passive cleanup.
 // Never call stop()/invalidateSize()/camera methods on that removed instance.
export const leafletCameraAlive=map=>Boolean(map?.getPane?.('mapPane')&&map.getPane('mapPane').parentNode===map.getContainer());
// Leaflet 1.9 schedules a 250 ms zoom-end timer that remove() does not
// cancel. During provider swaps the old callback must not read a removed pane.
export function guardLeafletZoomOnUnload(map){
 const discardPendingZoom=()=>{if(map._animatingZoom===true)map._animatingZoom=false;};
 map.on?.('unload',discardPendingZoom);
 return()=>map.off?.('unload',discardPendingZoom);
}
export const LeafletMapRefiner=({focusLocation,radiusKm=MAP_VIEW_RADIUS_KM,selection,routes,points})=>{
 const map=useMap();
 useEffect(()=>guardLeafletZoomOnUnload(map),[map]);
 useEffect(()=>createProviderLabelLayout(map.getContainer(),schedule=>{map.on('moveend zoomend',schedule);return ()=>map.off('moveend zoomend',schedule);}),[map]);
 useEffect(()=>{
  let frame=0;
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>{if(leafletCameraAlive(map))map.invalidateSize({pan:false,debounceMoveend:true});});}):null;
  observer?.observe(map.getContainer());
  return()=>{cancelAnimationFrame(frame);observer?.disconnect();};
 },[map]);
 useAppCameraIntent({
  element:map.getContainer(),focusLocation,radiusKm,selection,routes,points,
  fit:(bounds,padding)=>{
    if(!leafletCameraAlive(map))return;
    const target=[[bounds.south,bounds.west],[bounds.north,bounds.east]];
    const options={paddingTopLeft:[padding.left,padding.top],paddingBottomRight:[padding.right,padding.bottom],maxZoom:16,duration:.56};
    if(prefersReducedMapMotion())map.fitBounds(target,{...options,animate:false});
    else map.flyToBounds(target,options);
  },
  cancelMotion:()=>{if(leafletCameraAlive(map))map.stop();},
  readView:()=>leafletCameraAlive(map)?{center:map.getCenter(),zoom:map.getZoom()}:null,
  previewView:point=>{if(!leafletCameraAlive(map))return false;map.setView(point,Math.min(map.getMaxZoom(),16),{animate:false});return true;},
  adjustView:action=>{
    if(!leafletCameraAlive(map))return false;
    const motion={animate:!prefersReducedMapMotion(),duration:.35};
    if(action==='zoom-in'||action==='zoom-out'){const current=map.getZoom(),next=Math.max(map.getMinZoom(),Math.min(map.getMaxZoom(),current+(action==='zoom-in'?1:-1)));if(current===next)return false;map.setZoom(next,motion);return true;}
    const offsets={'pan-north':[0,-100],'pan-south':[0,100],'pan-east':[100,0],'pan-west':[-100,0]};
    if(!offsets[action])return false;map.panBy(offsets[action],motion);return true;
  },
  restoreView:view=>{if(leafletCameraAlive(map)){if(prefersReducedMapMotion())map.setView(view.center,view.zoom,{animate:false});else map.flyTo(view.center,view.zoom,{duration:.56});}},
  pan:(point,padding)=>{
    if(!leafletCameraAlive(map))return;
    const pixel=map.project([point.lat,point.lng]).add([(padding.right-padding.left)/2,(padding.bottom-padding.top)/2]);
    map.panTo(map.unproject(pixel),{animate:!prefersReducedMapMotion(),duration:.55});
  },
  subscribeManual:callback=>{
    const el=map.getContainer();map.on('dragstart',callback);el.addEventListener('wheel',callback,{passive:true});el.addEventListener('touchmove',callback,{passive:true});
    const keyboard=e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-','=','PageUp','PageDown'].includes(e.key))callback();};
    el.addEventListener('keydown',keyboard);el.addEventListener('dblclick',callback,{passive:true});
    return ()=>{map.off('dragstart',callback);el.removeEventListener('wheel',callback);el.removeEventListener('touchmove',callback);el.removeEventListener('keydown',keyboard);el.removeEventListener('dblclick',callback);};
  }
 });return null;
};
