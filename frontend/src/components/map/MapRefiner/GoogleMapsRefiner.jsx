import React, { useState, useEffect } from 'react';
import { useMap as useGoogleMap } from '@vis.gl/react-google-maps';
import { MAP_VIEW_RADIUS_KM } from '../mapViewModel';
import { useAppCameraIntent } from './useAppCameraIntent';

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
 useEffect(()=>{if(map&&styles)map.setOptions({styles});},[map,styles]);
 useAppCameraIntent({
  element:map?.getDiv(),focusLocation,radiusKm,selection,routes,points,
  fit:(bounds,padding)=>map.fitBounds(bounds,padding),
  pan:(point,padding)=>{
   const projection=map.getProjection(),zoom=map.getZoom();
   if(!projection||!Number.isFinite(zoom))return;
   const center=projection.fromLatLngToPoint(new window.google.maps.LatLng(point.lat,point.lng));
   const scale=2**zoom;
   const shifted=new window.google.maps.Point(center.x+(padding.right-padding.left)/(2*scale),center.y+(padding.bottom-padding.top)/(2*scale));
   const target=projection.fromPointToLatLng(shifted);
   if(target)map.panTo(target);
  },
  subscribeManual:callback=>{
   const drag=map.addListener('dragstart',callback);
   const elm=map.getDiv();elm.addEventListener('wheel',callback,{passive:true});elm.addEventListener('touchmove',callback,{passive:true});
   return ()=>{drag.remove();elm.removeEventListener('wheel',callback);elm.removeEventListener('touchmove',callback);};
  }
 });
 return null;
};
