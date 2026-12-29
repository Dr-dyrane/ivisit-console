import {useMapGroupSheetReveal} from './useMapGroupSheetReveal';
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AlertTriangle, Ambulance, Hospital, LocateFixed, MapPin, Layers, X } from 'lucide-react';
import { getRadiusBounds, isWithinMapRadius, MAP_VIEW_RADIUS_KM } from './mapViewModel';
import { groupFallbackMarkers, projectVisibleRouteSegments } from './mapFallbackModel';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { MapSpatialScene, MapSpatialLens } from './MapSpatialScene';
import { getDemoOsmBounds } from '../../demo/osm/lagosDemoMap';
import { GeminiDemoBackdrop, GeminiDemoBasemap } from './GeminiDemoBasemap';
import { DemoProviderMarker } from './MarkerIcons/DemoProviderMarker';
import { getProviderMarkerHtml } from './MarkerIcons/providerMarker';

const LAGOS_CENTER = { lat: 6.5244, lng: 3.3792 };

const MARKER_META = {
	emergency: {
		Icon: AlertTriangle,
		tone: 'bg-destructive text-white',
		label: 'Request',
	},
	ambulance: {
		Icon: Ambulance,
		tone: 'bg-info text-white',
		label: 'Unit',
	},
	hospital: {
		Icon: Hospital,
		tone: 'bg-success text-white',
		label: 'Hospital',
	},
	user: {
		Icon: LocateFixed,
		tone: 'bg-violet-600 text-white',
		label: 'You',
	},
};

const readCoordinate = (value) => {
	if (value === null || value === undefined || value === '') return null;
	const parsed = Number(value);
	return Number.isFinite(parsed) ? parsed : null;
};

const getMarkerName = (marker) => {
	if (marker.type === 'user') return 'Your location';
	const data = marker.data || {};
	return (
		data.name ||
		data.call_sign ||
		data.vehicle_number ||
		data.display_id ||
		(data.id ? `#${String(data.id).slice(-6)}` : MARKER_META[marker.type]?.label || 'Location')
	);
};

const getBounds = (markers) => {
	const fallback = {
		minLat: LAGOS_CENTER.lat - 0.04,
		maxLat: LAGOS_CENTER.lat + 0.04,
		minLng: LAGOS_CENTER.lng - 0.04,
		maxLng: LAGOS_CENTER.lng + 0.04,
	};

	if (!markers.length) return fallback;

	return markers.reduce(
		(bounds, marker) => ({
			minLat: Math.min(bounds.minLat, marker.lat),
			maxLat: Math.max(bounds.maxLat, marker.lat),
			minLng: Math.min(bounds.minLng, marker.lng),
			maxLng: Math.max(bounds.maxLng, marker.lng),
		}),
		{
			minLat: markers[0].lat,
			maxLat: markers[0].lat,
			minLng: markers[0].lng,
			maxLng: markers[0].lng,
		}
	);
};

export const MapFallback = ({
	filteredRequests = [],
	ambulances = [],
	hospitals = [],
	activeRoutes = [],
	simulationPreview = false,
	demoBasemap = false,
	demoReplay = null,
	theme = null,
	showLayers = {},
	userLocation = null,
	privateLocation = false,
	focusLocation = null,
	viewRadiusKm = MAP_VIEW_RADIUS_KM,
	selectedMarker = null,
	setSelectedMarker = null,
}) => {
	const plottingArea = useRef(null);
	const [plotSize, setPlotSize] = useState({ width: 300, height: 360 });
	const [openedGroup, setOpenedGroup] = useState(null);
    const chooserRef=useRef(null);

	useEffect(() => {
		const element = plottingArea.current;
		if (!element) return;
		const measure = () => setPlotSize({ width: element.clientWidth, height: element.clientHeight });
		measure();
		if (typeof ResizeObserver === 'undefined') return;
		const observer = new ResizeObserver(measure);
		observer.observe(element);
		return () => observer.disconnect();
	}, []);
	const demoScene=demoBasemap&&!privateLocation;
	const osmBounds=useMemo(()=>demoScene ? getDemoOsmBounds(plotSize.width,plotSize.height) : null,[demoScene,plotSize]);
	const markers = useMemo(() => {
		const collected = [];

		if (showLayers.emergencies !== false) {
			for (const request of filteredRequests) {
				const lat = readCoordinate(request?.lat);
				const lng = readCoordinate(request?.lng);
				if (lat !== null && lng !== null) {
					collected.push({ type: 'emergency', id: `emergency-${request.id}`, lat, lng, data: request });
				}
			}
		}

		if (showLayers.ambulances !== false) {
			for (const ambulance of ambulances) {
				const lat = readCoordinate(ambulance?.lat);
				const lng = readCoordinate(ambulance?.lng);
				if (lat !== null && lng !== null) {
					collected.push({ type: 'ambulance', id: `ambulance-${ambulance.id}`, lat, lng, data: ambulance });
				}
			}
		}

		if (showLayers.hospitals !== false) {
			for (const hospital of hospitals) {
				const lat = readCoordinate(hospital?.lat);
				const lng = readCoordinate(hospital?.lng);
				if (lat !== null && lng !== null) {
					collected.push({ type: 'hospital', id: `hospital-${hospital.id}`, lat, lng, data: hospital });
				}
			}
		}

		if (userLocation) {
			const lat = readCoordinate(userLocation.lat);
			const lng = readCoordinate(userLocation.lng);
			if (lat !== null && lng !== null) {
				collected.push({ type: 'user', id: 'user-location', lat, lng, data: { id: 'user-location' } });
			}
		}

		return collected;
	}, [ambulances, filteredRequests, hospitals, showLayers, userLocation]);

	const visibleMarkers = useMemo(() => {
		if(osmBounds)return markers.filter(({lat,lng})=>lat>=osmBounds.minLat&&lat<=osmBounds.maxLat&&lng>=osmBounds.minLng&&lng<=osmBounds.maxLng);
		if (!focusLocation) return markers;
		return markers.filter((marker) => (
			isWithinMapRadius(marker, focusLocation, viewRadiusKm)
		));
	}, [focusLocation, markers, osmBounds, viewRadiusKm]);
	const bounds = useMemo(() => {
		if(osmBounds)return osmBounds;
		const radiusBounds = focusLocation ? getRadiusBounds(focusLocation, viewRadiusKm) : null;
		return radiusBounds ? { minLat: radiusBounds.south, maxLat: radiusBounds.north, minLng: radiusBounds.west, maxLng: radiusBounds.east } : getBounds(visibleMarkers);
	}, [focusLocation, osmBounds, viewRadiusKm, visibleMarkers]);
	const selectedId = selectedMarker?.data?.id ? `${selectedMarker.type}-${selectedMarker.data.id}` : null;
	const groups = useMemo(() => groupFallbackMarkers(visibleMarkers, bounds, plotSize.width, plotSize.height), [visibleMarkers, bounds, plotSize]);
    const activeGroup=groups.some(group=>group.id===openedGroup&&group.members.length>1)?openedGroup:null;
    useMapGroupSheetReveal(plottingArea,chooserRef,activeGroup);
    useEffect(()=>{if(openedGroup&&!activeGroup)setOpenedGroup(null);},[openedGroup,activeGroup]);
	const routeSegments = useMemo(() => projectVisibleRouteSegments(activeRoutes, bounds), [activeRoutes, bounds]);
	const traveled=useMemo(()=>demoScene&&demoReplay?.frame?.traveledPositions
		? projectVisibleRouteSegments([{id:'demo-traveled-road',simulated:true,positions:demoReplay.frame.traveledPositions}],bounds)
		: [],[demoScene,demoReplay,bounds]);
	const selectPoint = (marker) => {
		setOpenedGroup(null);
		if (marker.type !== 'user') setSelectedMarker?.({ type: marker.type, data: marker.data });
	};

	return (
		<div className="relative h-full w-full overflow-hidden bg-background" data-map-fallback="route-owned">
			{demoScene ? <GeminiDemoBackdrop theme={theme} /> : <MapSpatialScene />}
            <div ref={plottingArea} className={demoScene?"absolute inset-0":"absolute map-spatial-plot"}>
                {demoScene && <GeminiDemoBasemap theme={theme} bounds={bounds} focus={Boolean(demoReplay?.mappedRoad)} />}
                {focusLocation && !demoScene && <MapSpatialLens radiusKm={viewRadiusKm} />}
                {(routeSegments.length > 0 || traveled.length > 0) && <svg className="absolute inset-0 h-full w-full pointer-events-none text-primary" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
                  {traveled.map(segment=><polyline key={segment.id} data-demo-traveled-route fill="none"
                    points={segment.points.map(({x,y})=>`${x*100},${y*100}`).join(' ')} stroke={theme==='dark'?'#94a3b8':'#64748b'} opacity=".58" strokeDasharray="4 5" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />)}
                  {routeSegments.map(segment => segment.simulated
                    ? <polyline key={segment.id} data-simulated-route fill="none" points={segment.points.map(({x,y})=>`${x*100},${y*100}`).join(' ')} stroke={demoScene&&demoReplay?.frame?.delayed ? (theme==='dark'?'#fbbf24':'#b45309') : segment.color||'currentColor'} strokeDasharray={demoScene&&demoReplay?.frame?.delayed ? '5 7' : undefined} opacity={segment.opacity} strokeWidth={segment.weight} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke"/>
                    : <line key={segment.id} x1={segment.points[0].x*100} y1={segment.points[0].y*100} x2={segment.points[1].x*100} y2={segment.points[1].y*100} stroke={segment.color || "currentColor"} opacity={segment.opacity ?? .8} strokeWidth={segment.weight || 3} vectorEffect="non-scaling-stroke" strokeDasharray={`6 ${segment.dashGap || 12}`} />)}
                </svg>}
			{groups.map(group => {
				const marker = group.members[0];
				const clustered = group.members.length > 1;
				const meta = MARKER_META[marker.type] || MARKER_META.emergency;
				const Icon = clustered ? Layers : meta.Icon;
				const isSelected = group.members.some(member => member.id === selectedId);
				const isInteractive = clustered || marker.type !== 'user';
				const MarkerElement = isInteractive ? 'button' : 'div';
				const left = `${group.point.x * 100}%`;
				const top = `${group.point.y * 100}%`;
				const position = { left: group.offsetX ? `calc(${left} + ${group.offsetX}px)` : left, top };
				const markerProps = isInteractive ? {
					type: 'button',
					...(!clustered && { onClick: () => selectPoint(marker), 'aria-pressed': isSelected }),
				} : { role: 'img' };
				const useProviderVisual=demoScene&&(clustered||marker.type!=='user');
				const pin = (
					<MarkerElement key={group.id} {...markerProps}
						className="absolute z-10 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-1 focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
						style={position} data-simulated-unit={!clustered&&marker.data.simulatedVehicle?true:undefined}
						aria-label={clustered ? `${group.members.length} nearby points` : `${meta.label}: ${getMarkerName(marker)}`}>
						{useProviderVisual ? <DemoProviderMarker group={group} selection={selectedMarker} routes={activeRoutes} selected={isSelected} /> : <>
						<span className={`flex h-11 min-w-11 items-center justify-center gap-1 rounded-pill px-2 map-spatial-pin ${clustered ? 'bg-foreground text-background' : meta.tone} ${isSelected ? 'opacity-100' : 'opacity-90'}`}>
							<Icon className="h-5 w-5" aria-hidden="true" />{clustered && <span className="text-xs font-semibold tabular-nums">{group.members.length}</span>}
						</span>
						<span className={`${marker.data.simulatedVehicle ? 'max-w-11' : 'max-w-[6.5rem]'} truncate rounded-pill chrome-glass px-2 py-1 text-[10px] font-semibold text-foreground shadow-e2`}>{clustered ? 'Nearby points' : getMarkerName(marker)}</span>
                        {clustered && <span className="flex items-center gap-1 rounded-pill chrome-glass px-2 py-1" aria-hidden="true">{Object.entries(MARKER_META).filter(([kind]) => group.members.some(member => member.type === kind)).map(([kind, details]) => <span key={kind} className={`${details.tone} h-2 w-2 rounded-pill`} />)}</span>}
					</>}
					</MarkerElement>
				);
				if (!clustered) return (
					<React.Fragment key={group.id}>
						{group.offsetX && <svg aria-hidden="true" width={Math.abs(group.offsetX)} height="12"
							className="pointer-events-none absolute z-10 -translate-y-1/2 overflow-visible text-primary"
							style={{ left: group.offsetX < 0 ? position.left : left, top }}>
							<line x2="100%" y1="6" y2="6" stroke="currentColor" strokeDasharray="3 3" strokeWidth="2" />
							<circle cx={group.offsetX < 0 ? '100%' : 0} cy="6" r="4" fill="currentColor" stroke="hsl(var(--background))" strokeWidth="1.5" />
						</svg>}
						{pin}
					</React.Fragment>
				);
				return (
					<Popover key={group.id} open={openedGroup === group.id} onOpenChange={open => setOpenedGroup(current => open ? group.id : current === group.id ? null : current)}>
						<PopoverTrigger asChild>{pin}</PopoverTrigger>
						<PopoverContent ref={chooserRef} data-map-fallback-group aria-label="Choose a map point" collisionPadding={12} sideOffset={8}
							className="z-[450] max-h-[35dvh] w-64 max-w-full overflow-y-auto rounded-card chrome-glass p-3 shadow-e3">
							<section aria-label="Nearby map points">
								<div className="flex items-center justify-between gap-2 px-1"><h2 className="text-sm font-semibold">{group.members.length} nearby points</h2><button type="button" aria-label="Close nearby points" onClick={() => setOpenedGroup(null)} className="flex h-11 w-11 items-center justify-center rounded-button"><X className="h-4 w-4" /></button></div>
								{group.members.map(marker => {
									const meta = MARKER_META[marker.type];
									const Icon = meta.Icon;
									const contents = <>{demoScene&&marker.type!=='user'
									? <span aria-hidden="true" className="provider-group-glyph shrink-0" dangerouslySetInnerHTML={{__html:getProviderMarkerHtml(marker.type,marker.data)}}/>
									: <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-pill ${meta.tone}`}><Icon className="h-4 w-4" /></span>}
									<span className="min-w-0 flex-1 text-left"><span className="block text-sm font-medium">{getMarkerName(marker)}</span><span className="block text-xs text-muted-foreground">{meta.label}</span></span></>;
									return marker.type === 'user' ? <div key={marker.id} className="flex min-h-11 items-center gap-2 p-1">{contents}</div> : <button key={marker.id} type="button" className="flex min-h-11 w-full items-center gap-2 rounded-button p-1 hover:bg-foreground/5 focus-visible:outline focus-visible:outline-primary" onClick={() => selectPoint(marker)}>{contents}</button>;
								})}
							</section>
						</PopoverContent>
					</Popover>
				);
			})}
			</div>

			{demoScene&&<a data-osm-demo-attribution href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer" className="absolute left-1/2 top-[calc(env(safe-area-inset-top,0px)+42px)] z-[130] -translate-x-1/2 whitespace-nowrap rounded-pill bg-background/90 px-2 py-0.5 text-[10px] font-medium text-foreground underline">© OpenStreetMap contributors</a>}
			<div className="map-fallback-route-status absolute bottom-[calc(env(safe-area-inset-bottom)+6.25rem)] left-4 z-20 max-w-[calc(100%_-_5.5rem)] md:bottom-6 md:left-6">
				<div className="flex items-center gap-2 rounded-button bg-background/85 px-3 py-2 shadow-e2 backdrop-blur-xl" role="status">
					<MapPin className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" /><span className="text-xs font-medium text-foreground">{privateLocation ? 'Private location · no basemap' : demoScene ? 'Lagos OSM map excerpt' : simulationPreview ? 'Demo map · schematic' : 'Limited map · ' + visibleMarkers.length + ' points'}{routeSegments.length ? routeSegments.some(route=>route.simulated)?' · Simulated route':' · Straight-line preview' : ''}</span><span className="sr-only">{visibleMarkers.length ? 'Select a point' : 'No map points in this area'}</span>
				</div>
			</div>
		</div>
	);
};
