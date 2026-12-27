import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useMap as useGoogleMap } from '@vis.gl/react-google-maps';
import { getRouteStrokeOptions } from '../MapRenderers/google-maps/presentation';

/**
 * GoogleMapsSmartRoute
 * Draws road-following routes using the modern Google Routes library.
 * Falls back to a deterministic straight segment if routing is unavailable.
 */
export const GoogleMapsSmartRoute = ({ start, end, options, previewOptions, routable = true, onRouteState, onGeometry, onMetrics }) => {
	const map = useGoogleMap();
	const polylineRef = useRef(null);
	const routesLibPromiseRef = useRef(null);
	const requestSeqRef = useRef(0);
    const fallbackRef=useRef(true);
    const roadRef=useRef(null);
    const previewRef=useRef(previewOptions);
    previewRef.current=previewOptions;
    const directOptions=()=>previewRef.current || getRouteStrokeOptions({color:optionsRef.current.strokeColor,dashed:true});
    const optionsRef=useRef(options);
    optionsRef.current=options;
    const onStateRef=useRef(onRouteState);
    onStateRef.current=onRouteState;
    const geometryRef=useRef(onGeometry);geometryRef.current=onGeometry;
    const metricsRef=useRef(onMetrics);metricsRef.current=onMetrics;
    const [routedEndpoints,setRoutedEndpoints]=useState(null);
    const latestEndpoints=useRef(null);
    const sameDestination=(a,b)=>Boolean(a&&b&&a.endLat===b.endLat&&a.endLng===b.endLng);

	const endpoints = useMemo(() => {
		if (!start || !end) return null;
		const startLat = Number(start.lat);
		const startLng = Number(start.lng);
		const endLat = Number(end.lat);
		const endLng = Number(end.lng);
		if (![startLat, startLng, endLat, endLng].every(Number.isFinite)) return null;
		return { startLat, startLng, endLat, endLng };
	}, [start?.lat, start?.lng, end?.lat, end?.lng]);

    latestEndpoints.current=endpoints;
    useEffect(()=>{
      if (!map || !routable) return undefined;
      const sync=()=>setRoutedEndpoints(previous=>{
        const next=latestEndpoints.current;
        if(!next || !previous) return next;
        const movement=Math.hypot(next.startLat-previous.startLat,next.startLng-previous.startLng);
        const destinationChanged=next.endLat!==previous.endLat||next.endLng!==previous.endLng;
        // Recompute no more than once per five seconds, and only after meaningful movement.
        return destinationChanged||movement>=0.00035?next:previous;
      });
      sync();
      const interval=setInterval(sync,5000);
      return ()=>clearInterval(interval);
    },[map,routable]);
    useEffect(()=>{
      if(routable && endpoints && !sameDestination(routedEndpoints,endpoints)) setRoutedEndpoints(endpoints);
    },[endpoints,routedEndpoints,routable]);

	useEffect(() => {
		if (!map) return undefined;

		if (!polylineRef.current) {
			polylineRef.current = new window.google.maps.Polyline({
				path: [],
				...directOptions(),
			});
			polylineRef.current.setMap(map);
		}

		return () => { polylineRef.current?.setMap(null); polylineRef.current=null; roadRef.current=null; metricsRef.current?.(null); };
	}, [map]);

	useEffect(() => {
		if (polylineRef.current) {
      polylineRef.current.setOptions({icons:[], ...(fallbackRef.current?directOptions():options)});
    }
  }, [options, previewOptions]);

  // Paint the current direct connection immediately, including before the route
  // provider responds, and for historical/administrative relationships.
  useEffect(() => {
    if (!map || !polylineRef.current) return;
    if(!endpoints){metricsRef.current?.(null);roadRef.current=null;polylineRef.current.setOptions({path:[]});return;}
    // Preserve the last provider geometry during the same leg's GPS refresh.
    // Do not let routine telemetry paint a straight line over a good road path.
    if(routable && sameDestination(roadRef.current,endpoints)) return;
    roadRef.current=null;
    fallbackRef.current=true;
    polylineRef.current.setOptions({icons:[], ...directOptions(), path:[
      {lat:endpoints.startLat,lng:endpoints.startLng},
      {lat:endpoints.endLat,lng:endpoints.endLng},
    ]});
    onStateRef.current?.('preview');
    geometryRef.current?.(null);
    metricsRef.current?.(null);
  }, [map, endpoints, routable]);

	useEffect(() => {
		if (!map || !routable || !routedEndpoints || !window.google?.maps) return undefined;
        const endpoints=routedEndpoints;
		let isCancelled = false;
		const requestId = ++requestSeqRef.current;

		const fallbackPath = [
			{ lat: endpoints.startLat, lng: endpoints.startLng },
			{ lat: endpoints.endLat, lng: endpoints.endLng },
		];

		const getRoutesLib = async () => {
			if (!routesLibPromiseRef.current) {
				routesLibPromiseRef.current = window.google.maps.importLibrary('routes').catch(error=>{routesLibPromiseRef.current=null;throw error;});
			}
			return routesLibPromiseRef.current;
		};

		const updatePolyline = (path, isFallback = false, metrics=null) => {
			if (!polylineRef.current || !sameDestination(latestEndpoints.current,endpoints)) return;
            // A moving start may change before the provider responds. Accept
            // this request's geometry for this destination, then refresh it on
            // the existing throttled cadence; stale requests are sequence-gated.
            if(isFallback && sameDestination(roadRef.current,endpoints)){
              onStateRef.current?.('stale-road');
              metricsRef.current?.(null);
              return;
            }
            metricsRef.current?.(isFallback?null:metrics);
            roadRef.current=isFallback?null:endpoints;
            fallbackRef.current=isFallback;
            onStateRef.current?.(isFallback?"preview":"road");
            geometryRef.current?.(isFallback?null:{destination:[endpoints.endLat,endpoints.endLng],positions:path.map(p=>[typeof p.lat==="function"?p.lat():p.lat,typeof p.lng==="function"?p.lng():p.lng])});
			polylineRef.current.setOptions({
				icons:[], ...(isFallback ? directOptions() : optionsRef.current),
				path,
			});
		};

		(async () => {
			try {
				const routesLib = await getRoutesLib();
				const Route = routesLib?.Route;
				if(isCancelled || requestId!==requestSeqRef.current)return;
                if (!Route || typeof Route.computeRoutes !== 'function') {
					updatePolyline(fallbackPath,true);
					return;
				}

				const routeRequest = {
					origin: { lat: endpoints.startLat, lng: endpoints.startLng },
					destination: { lat: endpoints.endLat, lng: endpoints.endLng },
					travelMode: routesLib.TravelMode?.DRIVING ?? 'DRIVING',
					routingPreference:
						routesLib.RoutingPreference?.TRAFFIC_AWARE_OPTIMAL ??
						routesLib.RoutingPreference?.TRAFFIC_AWARE ??
						'TRAFFIC_AWARE',
					polylineQuality:
						routesLib.PolylineQuality?.HIGH_QUALITY ?? 'HIGH_QUALITY',
					fields: ['path','durationMillis','distanceMeters'],
				};

				const response = await Route.computeRoutes(routeRequest);
				if (isCancelled || requestId !== requestSeqRef.current) return;

				const routePath = response?.routes?.[0]?.path;
				if (Array.isArray(routePath) && routePath.length > 1) {
					const normalizedPath = routePath
						.map((point) => {
							const lat = typeof point?.lat === 'function' ? point.lat() : Number(point?.lat);
							const lng = typeof point?.lng === 'function' ? point.lng() : Number(point?.lng);
							if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
							return { lat, lng };
						})
						.filter(Boolean);

					if (normalizedPath.length > 1) {
						const result=response.routes[0];
                        const number=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0?value:null;
                        updatePolyline(normalizedPath,false,{durationMillis:number(result.durationMillis),distanceMeters:number(result.distanceMeters),calculatedAt:Date.now(),origin:[endpoints.startLat,endpoints.startLng],destination:[endpoints.endLat,endpoints.endLng]});
						return;
					}
				}

				updatePolyline(fallbackPath,true);
			} catch (error) {
				if (isCancelled || requestId !== requestSeqRef.current) return;
				console.warn('[GoogleMapsSmartRoute] Traffic-aware route unavailable, using fallback path.', error);
				updatePolyline(fallbackPath,true);
			}
		})();

		return () => {
			isCancelled = true;
		};
	}, [map, routedEndpoints, routable]);

	useEffect(() => {
		return () => {
			if (polylineRef.current) {
				polylineRef.current.setMap(null);
				polylineRef.current = null;
			}
		};
	}, []);

	return null;
};
