import {useEffect} from 'react';
import {createProviderLabelLayout} from '../MarkerIcons/providerLabelLayout';
import {useMap} from 'react-leaflet';
import {MAP_VIEW_RADIUS_KM} from '../mapViewModel';
import {useAppCameraIntent} from './useAppCameraIntent';
import {prefersReducedMapMotion} from './appMapCamera';
export const LeafletMapRefiner=({focusLocation,radiusKm=MAP_VIEW_RADIUS_KM,selection,routes,points})=>{
 const map=useMap();
 useEffect(()=>createProviderLabelLayout(map.getContainer(),schedule=>{map.on('moveend zoomend',schedule);return ()=>map.off('moveend zoomend',schedule);}),[map]);
 useEffect(()=>{
  let frame=0;
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>map.invalidateSize({pan:false,debounceMoveend:true}));}):null;
  observer?.observe(map.getContainer());
  return()=>{cancelAnimationFrame(frame);observer?.disconnect();};
 },[map]);
 useAppCameraIntent({
  element:map.getContainer(),focusLocation,radiusKm,selection,routes,points,
  fit:(bounds,padding)=>{
    const target=[[bounds.south,bounds.west],[bounds.north,bounds.east]];
    const options={paddingTopLeft:[padding.left,padding.top],paddingBottomRight:[padding.right,padding.bottom],maxZoom:16,duration:.56};
    if(prefersReducedMapMotion())map.fitBounds(target,{...options,animate:false});
    else map.flyToBounds(target,options);
  },
  cancelMotion:()=>map.stop(),
  pan:(point,padding)=>{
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
