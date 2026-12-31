import React, { useState, useEffect, useMemo } from 'react';
import { useMap as useGoogleMap } from '@vis.gl/react-google-maps';
import { MAP_VIEW_RADIUS_KM } from '../mapViewModel';
import {createProviderLabelLayout} from '../MarkerIcons/providerLabelLayout';
import { useAppCameraIntent } from './useAppCameraIntent';
import {createGoogleCameraMotion} from './googleCameraMotion';

// Google Maps Polyline Component
export const GoogleMapsPolyline = ({ path, options }) => {
	const map = useGoogleMap();
	const [polyline, setPolyline] = useState(null);

	// Create Polyline on mount
	useEffect(() => {
		if (!map) return;

		const line = new window.google.maps.Polyline({
			path: [], // Initialize empty
			...options,
		});

		line.setMap(map);
		setPolyline(line);

		return () => {
			line.setMap(null);
		};
		// eslint-disable-next-line react-hooks/exhaustive-deps
	}, [map]);

	// Update path and options
	useEffect(() => {
		if (polyline) {
			polyline.setOptions({ path, ...options });
		}
	}, [polyline, path, options]);

	return null;
};

export const GoogleMapsMapRefiner = ({focusLocation,radiusKm=MAP_VIEW_RADIUS_KM,styles,selection,routes,points}) => {
 const map=useGoogleMap();
 const camera=useMemo(()=>map&&window.google?.maps?createGoogleCameraMotion(map,window.google.maps):null,[map]);
 useEffect(()=>{if(!map)return;map.setOptions({isFractionalZoomEnabled:true});return ()=>camera?.cancel();},[map,camera]);
 useEffect(()=>{if(map&&styles)map.setOptions({styles});},[map,styles]);
 useEffect(()=>{
  if(!map)return;
  return createProviderLabelLayout(map.getDiv(),schedule=>{const listeners=[map.addListener('idle',schedule),map.addListener('dragend',schedule),map.addListener('zoom_changed',schedule)];return ()=>listeners.forEach(listener=>listener.remove());});
 },[map]);
 useAppCameraIntent({
  element:map?.getDiv(),focusLocation,radiusKm,selection,routes,points,
  fit:(bounds,padding)=>{if(!camera?.fit(bounds,padding))map.fitBounds(bounds,padding);},
  pan:(point,padding)=>camera?.pan(point,padding),
  cancelMotion:()=>camera?.cancel(),
  readView:()=>{const center=map?.getCenter(),zoom=map?.getZoom();return center&&Number.isFinite(zoom)?{center:{lat:center.lat(),lng:center.lng()},zoom}:null;},
  previewView:point=>{if(!map)return false;map.moveCamera({center:point,zoom:16});return true;},
  adjustView:action=>{
    if(!map)return false;
    if(action==='zoom-in'||action==='zoom-out'){const current=map.getZoom(),next=Math.max(3,Math.min(19,current+(action==='zoom-in'?1:-1)));if(!Number.isFinite(current)||current===next)return false;map.setZoom(next);return true;}
    const offsets={'pan-north':[0,-100],'pan-south':[0,100],'pan-east':[100,0],'pan-west':[-100,0]};
    if(!offsets[action])return false;map.panBy(...offsets[action]);return true;
  },
  restoreView:view=>{if(!camera?.restore(view))map?.moveCamera({center:view.center,zoom:view.zoom});},
  subscribeManual:callback=>{
   const drag=map.addListener('dragstart',callback);
   const elm=map.getDiv();elm.addEventListener('wheel',callback,{passive:true});elm.addEventListener('touchmove',callback,{passive:true});
   const keyboard=e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-','=','PageUp','PageDown'].includes(e.key))callback();};
   elm.addEventListener('keydown',keyboard);elm.addEventListener('dblclick',callback,{passive:true});
   return ()=>{drag.remove();elm.removeEventListener('wheel',callback);elm.removeEventListener('touchmove',callback);elm.removeEventListener('keydown',keyboard);elm.removeEventListener('dblclick',callback);};
  }
 });
 return null;
};
