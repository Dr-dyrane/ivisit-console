import React, { useState } from 'react';
import 'leaflet/dist/leaflet.css';
import {
	MapContainer,
	TileLayer,
    AttributionControl,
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
    selectedMarker,
}) => {
    return <LeafletBasemap {...{center,zoom,emergencies,ambulances,hospitals,routes,userLocation,focusLocation,viewRadiusKm,showLayers,onMarkerClick,getStatusColor,getPriorityColor,theme,fallback,selectedMarker}} />;
};

const LeafletBasemap = ({center,zoom,emergencies,ambulances,hospitals,routes,userLocation,focusLocation,viewRadiusKm,showLayers,onMarkerClick,getStatusColor,getPriorityColor,theme,fallback,selectedMarker}) => {
    const [hasTiles, setHasTiles] = useState(false);
    const [tileError, setTileError] = useState(false);
    return (<div className={`relative isolate h-full w-full ivisit-osm-${theme}`} data-geographic-basemap={hasTiles ? 'ready' : 'unavailable'}>
        <style>{'.ivisit-osm-light .leaflet-tile-pane{filter:saturate(.45) contrast(.94) brightness(1.04)} .ivisit-osm-dark .leaflet-tile-pane{filter:invert(.96) hue-rotate(192deg) brightness(.68) saturate(.62)}'}</style>
        {!hasTiles && <div className="absolute inset-0 z-[2]">{fallback}</div>}
        <div className="absolute inset-0 z-[1]" style={{visibility: hasTiles ? 'visible' : 'hidden'}} aria-hidden={!hasTiles}>

		<MapContainer
			zoomControl={false}
            attributionControl={false}
            zoomSnap={0.25}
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
                keepBuffer={0}
				url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"

				attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
			/>

			<AttributionControl position="bottomleft" prefix={false} />
            <LeafletMapRefiner
				focusLocation={focusLocation || center}
				radiusKm={viewRadiusKm}
                selection={selectedMarker?.type==="ambulance"?{...selectedMarker,data:ambulances?.find(unit=>unit.id===selectedMarker.data?.id)||selectedMarker.data}:selectedMarker} routes={routes||[]} points={[...(showLayers.emergencies?emergencies||[]:[]),...(showLayers.ambulances?ambulances||[]:[]),...(showLayers.hospitals?hospitals||[]:[])]}
			/>

			{/* Routes/Polylines */}
			{routes &&
				routes.map((route, idx) => (
					<LeafletPolylineComponent
						key={route.id || `route-${idx}`}
						positions={route.positions}
						pathOptions={{
							color: route.color || "hsl(var(--primary))",
							weight: route.weight || 3,
							opacity: route.opacity ?? 0.8,
							dashArray: `6, ${route.dashGap || 12}`,
						}}
					/>
				))}

			{userLocation && (
				<Marker
					position={[userLocation.lat, userLocation.lng]} title="Your location" alt="Your location"
					zIndexOffset={160} icon={createMarkerIcon("user", null, getPriorityColor, getStatusColor)}
				/>
			)}

			{showLayers.emergencies &&
				emergencies.map((req) => (
					<Marker
						key={`emerg-${req.id}`}
						position={[req.lat, req.lng]} title={`Request: ${req.display_id || req.id}`} alt={`Request: ${req.display_id || req.id}`}
						icon={createMarkerIcon("emergency", req, getPriorityColor, getStatusColor, selectedMarker?.type==="emergency"&&selectedMarker?.data?.id===req.id)}
						eventHandlers={{ click: () => onMarkerClick("emergency", req) }}
					/>
				))}

			{showLayers.ambulances &&
				ambulances.map((amb) => (
					<Marker
						key={`amb-${amb.id}`}
						position={[amb.lat, amb.lng]} title={`Unit: ${amb.call_sign || amb.id}`} alt={`Unit: ${amb.call_sign || amb.id}`}
						zIndexOffset={200} icon={createMarkerIcon("ambulance", amb, getPriorityColor, getStatusColor, selectedMarker?.type==="ambulance"&&selectedMarker?.data?.id===amb.id)}
						eventHandlers={{ click: () => onMarkerClick("ambulance", amb) }}
					/>
				))}

			{showLayers.hospitals &&
				hospitals.map((hosp) => (
					<Marker
						key={`hosp-${hosp.id}`}
						position={[hosp.lat, hosp.lng]} title={`Hospital: ${hosp.name || hosp.id}`} alt={`Hospital: ${hosp.name || hosp.id}`}
						zIndexOffset={selectedMarker?.type==="hospital"&&selectedMarker?.data?.id===hosp.id?300:0} icon={createMarkerIcon("hospital", hosp, getPriorityColor, getStatusColor, selectedMarker?.type === "hospital" && selectedMarker?.data?.id === hosp.id)}
						eventHandlers={{ click: () => onMarkerClick("hospital", hosp) }}
					/>
				))}
		</MapContainer>
        </div>
        {hasTiles && (tileError || routes?.length > 0) && <div className="map-fallback-route-status absolute bottom-7 left-4 z-[3] rounded-button chrome-glass px-3 py-2 text-xs font-medium" role="status">{tileError ? 'Some map tiles unavailable' : 'Direct connection · not a driving route'}</div>}
        </div>
	);
};
