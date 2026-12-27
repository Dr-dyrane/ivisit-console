import React, { useState } from 'react';
import 'leaflet/dist/leaflet.css';
import {
	MapContainer,
	TileLayer,
	Marker,
	Polyline as LeafletPolylineComponent,
} from 'react-leaflet';
import { LeafletMapRefiner } from '../MapRefiner/LeafletMapRefiner';
import { createMarkerIcon } from '../MarkerIcons/createIcon';

export const LeafletMapRenderer = ({
	center,
	zoom,
	emergencies,
	ambulances,
	hospitals,
	routes, // Array of { positions: [[lat, lng], [lat, lng]], color: string }
	userLocation,
	focusLocation,
	viewRadiusKm,
	showLayers,
	onMarkerClick,
	getStatusColor,
	getPriorityColor,
	theme,
    fallback,
}) => {
    return <LeafletBasemap key={theme} {...{center,zoom,emergencies,ambulances,hospitals,routes,userLocation,focusLocation,viewRadiusKm,showLayers,onMarkerClick,getStatusColor,getPriorityColor,theme,fallback}} />;
};

const LeafletBasemap = ({center,zoom,emergencies,ambulances,hospitals,routes,userLocation,focusLocation,viewRadiusKm,showLayers,onMarkerClick,getStatusColor,getPriorityColor,theme,fallback}) => {
    const [hasTiles, setHasTiles] = useState(false);
    const [tileError, setTileError] = useState(false);
    return (<div className="relative isolate h-full w-full" data-geographic-basemap={hasTiles ? 'ready' : 'unavailable'}>
        {!hasTiles && <div className="absolute inset-0 z-[2]">{fallback}</div>}
        <div className="absolute inset-0 z-[1]" style={{visibility: hasTiles ? 'visible' : 'hidden'}} aria-hidden={!hasTiles}>

		<MapContainer
			zoomControl={false}
			center={center}
			zoom={zoom}
			style={{
				height: "100%",
				width: "100%",
				background: theme === "dark" ? "hsl(var(--background))" : "hsl(var(--background))",
			}}
		>
			<TileLayer
                eventHandlers={{ tileload: () => setHasTiles(true), tileerror: () => setTileError(true) }}
                keepBuffer={2}
				url={
					theme === "dark"
						? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
						: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png"
				}
				attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
			/>

			<LeafletMapRefiner
				focusLocation={focusLocation || center}
				radiusKm={viewRadiusKm}
			/>

			{/* Routes/Polylines */}
			{routes &&
				routes.map((route, idx) => (
					<LeafletPolylineComponent
						key={`route-${idx}`}
						positions={route.positions}
						pathOptions={{
							color: route.color || "hsl(var(--primary))",
							weight: route.dashed ? 4 : 5,
							opacity: 0.8,
							dashArray: route.dashed ? "12, 12" : undefined,
						}}
					/>
				))}

			{userLocation && (
				<Marker
					position={[userLocation.lat, userLocation.lng]} title="Your location" alt="Your location"
					icon={createMarkerIcon("user", null, getPriorityColor, getStatusColor)}
				/>
			)}

			{showLayers.emergencies &&
				emergencies.map((req) => (
					<Marker
						key={`emerg-${req.id}`}
						position={[req.lat, req.lng]} title={`Request: ${req.display_id || req.id}`} alt={`Request: ${req.display_id || req.id}`}
						icon={createMarkerIcon("emergency", req, getPriorityColor, getStatusColor)}
						eventHandlers={{ click: () => onMarkerClick("emergency", req) }}
					/>
				))}

			{showLayers.ambulances &&
				ambulances.map((amb) => (
					<Marker
						key={`amb-${amb.id}`}
						position={[amb.lat, amb.lng]} title={`Unit: ${amb.call_sign || amb.id}`} alt={`Unit: ${amb.call_sign || amb.id}`}
						icon={createMarkerIcon("ambulance", amb, getPriorityColor, getStatusColor)}
						eventHandlers={{ click: () => onMarkerClick("ambulance", amb) }}
					/>
				))}

			{showLayers.hospitals &&
				hospitals.map((hosp) => (
					<Marker
						key={`hosp-${hosp.id}`}
						position={[hosp.lat, hosp.lng]} title={`Hospital: ${hosp.name || hosp.id}`} alt={`Hospital: ${hosp.name || hosp.id}`}
						icon={createMarkerIcon("hospital", hosp, getPriorityColor, getStatusColor)}
						eventHandlers={{ click: () => onMarkerClick("hospital", hosp) }}
					/>
				))}
		</MapContainer>
        </div>
        {hasTiles && (tileError || routes?.length > 0) && <div className="absolute bottom-7 left-4 z-[3] rounded-button chrome-glass px-3 py-2 text-xs font-medium" role="status">{tileError ? 'Some map tiles unavailable' : 'Straight-line preview'}</div>}
        </div>
	);
};
