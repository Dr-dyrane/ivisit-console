import React, { useState, useCallback, useLayoutEffect, useRef } from 'react';
import 'leaflet/dist/leaflet.css';
import {useMapRouteNotice} from './useMapRouteNotice';
import L from 'leaflet';
import {visibleProviderMarkers,groupProviderMarkers,markerGroupHtml,groupIncludesSelection,providerMarkerRelevant} from '../MarkerIcons/providerMarkerGroups';
import {usePickupCollision} from '../MarkerIcons/usePickupCollision';
import {MapGroupChooser} from '../MarkerIcons/MapGroupChooser';
import {
	MapContainer,
    useMapEvents,
	TileLayer,
    AttributionControl,
	Marker,
	Polyline as LeafletPolylineComponent,
} from 'react-leaflet';
import { LeafletMapRefiner } from '../MapRefiner/LeafletMapRefiner';
import { createMarkerIcon } from '../MarkerIcons/createIcon';
import { LeafletVectorBasemap } from './LeafletVectorBasemap';
import { LeafletReplayMotion } from './LeafletReplayMotion';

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
    onRetryPrimary,
}) => {
    return <LeafletBasemap {...{center,zoom,emergencies,ambulances,hospitals,routes,userLocation,focusLocation,viewRadiusKm,showLayers,onMarkerClick,getStatusColor,getPriorityColor,theme,fallback,selectedMarker,onRetryPrimary}} />;
};

const LeafletBasemap = ({center,zoom,emergencies,ambulances,hospitals,routes,userLocation,focusLocation,viewRadiusKm,showLayers,onMarkerClick,getStatusColor,getPriorityColor,theme,fallback,selectedMarker,onRetryPrimary}) => {
    const [hasTiles, setHasTiles] = useState(false);
    const [tileError, setTileError] = useState(false);
    const [tileMode,setTileMode]=useState('vector');
    const vectorUnavailable=useCallback(()=>{setHasTiles(false);setTileMode('raster');},[]);
    const [groupIds,setGroupIds]=useState(null);
    const [movingGroup,setMovingGroup]=useState(null);
    const closeGroup=useCallback(()=>setGroupIds(null),[]);
    const movingRoute=routes?.find(route=>route.motion);
    const movingVehicle=!movingRoute?.motion.preview&&showLayers.ambulances&&ambulances?.find(unit=>unit.id===movingRoute?.motion.unitId);
    const collisionRoot=useRef(null);
    const livePickupId=ambulances?.find(unit=>unit.liveDispatchVehicle)?.current_call;
    const replayPickupId=movingRoute&&!movingRoute.motion.preview?movingRoute.motion.requestId:null;
    const pickupId=replayPickupId||livePickupId;
    usePickupCollision(collisionRoot,pickupId,showLayers.ambulances&&showLayers.emergencies);
    const visible=visibleProviderMarkers({requests:emergencies,ambulances,hospitals,showLayers});
    useMapRouteNotice(hasTiles?(movingRoute ? null : routes?.length ? "Direct connection · not a driving route" : onRetryPrimary ? "Using backup map" : null):tileError?"Street map unavailable":null,onRetryPrimary);
    return (<div ref={collisionRoot} className={`relative isolate h-full w-full ivisit-osm-${theme}`} data-geographic-basemap={hasTiles ? 'ready' : 'unavailable'} data-map-provider="openstreetmap" data-map-tile-mode={hasTiles?tileMode:tileMode==='vector'?'loading-vector':tileError?'limited':'loading-raster'}>
        <style>{'.ivisit-osm-light .leaflet-tile-pane{filter:grayscale(.52) saturate(.55) contrast(.83) brightness(1.08)} .ivisit-osm-dark .leaflet-tile-pane{filter:grayscale(.80) invert(.96) contrast(.85) brightness(.69) saturate(.35)}'}</style>
        {!hasTiles && <div className="absolute inset-0 z-[2]">{fallback}</div>}
        <div className="absolute inset-0 z-[1]" style={{visibility: hasTiles ? 'visible' : 'hidden'}} aria-hidden={!hasTiles}>

		<MapContainer
			zoomControl={false}
            attributionControl={false}
            zoomSnap={0.25}
            minZoom={1}
            maxZoom={18}
			center={center}
			zoom={zoom}
			style={{
				height: "100%",
				width: "100%",
				background: theme === "dark" ? "#141414" : "#F6F6F6",
			}}
		>
			{tileMode==='vector' ? <LeafletVectorBasemap theme={theme} onReady={()=>setHasTiles(true)} onUnavailable={vectorUnavailable}/> : <TileLayer
                eventHandlers={{ tileload: () => setHasTiles(true), tileerror: () => setTileError(true) }}
                keepBuffer={0}
				url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"

				attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
			/>}

			<AttributionControl position="bottomleft" prefix={false} />
            <LeafletMapRefiner
				focusLocation={focusLocation || center}
				radiusKm={viewRadiusKm}
                selection={!movingRoute&&selectedMarker?.type==="ambulance"?{...selectedMarker,data:ambulances?.find(unit=>unit.id===selectedMarker.data?.id)||selectedMarker.data}:selectedMarker} routes={routes||[]} points={[...(showLayers.emergencies?emergencies||[]:[]),...(showLayers.ambulances?ambulances||[]:[]),...(showLayers.hospitals?hospitals||[]:[])]}
			/>

			{/* Routes/Polylines */}
			{routes &&
				routes.filter(route=>!route.motion).map((route, idx) => (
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

            {movingRoute&&<LeafletReplayMotion route={movingRoute} vehicle={movingVehicle} arrivalGroup={movingGroup} onOpenGroup={setGroupIds} onSelect={onMarkerClick}/>}
            <LeafletProviderMarkers markers={visible} movingUnitId={movingVehicle?.id} movingArrived={movingRoute?.motion.arrived} arrivalFacilityId={movingRoute?.motion.facilityId} onMovingGroup={setMovingGroup} selectedMarker={selectedMarker} routes={routes} getPriorityColor={getPriorityColor} getStatusColor={getStatusColor}
              onOpenGroup={setGroupIds} closeGroup={closeGroup} onSelect={onMarkerClick}/>
		</MapContainer>
        </div>
        {hasTiles&&<MapGroupChooser ids={groupIds} markers={visible} onClose={closeGroup} onSelect={onMarkerClick}/>}
        </div>
	);
};

function LeafletProviderMarkers({markers,movingUnitId,movingArrived,arrivalFacilityId,onMovingGroup,selectedMarker,routes,getPriorityColor,getStatusColor,onOpenGroup,closeGroup,onSelect}){
    const map=useMapEvents({zoomend:()=>setZoom(map.getZoom()),dragstart:closeGroup});
    const [zoom,setZoom]=useState(()=>map.getZoom()||12);
    const isMoving=marker=>marker.type==='ambulance'&&marker.data.id===movingUnitId;
    // A passing ambulance is never swallowed by a screen-space cluster.
    const groupable=movingUnitId&&!movingArrived?markers.filter(marker=>!isMoving(marker)):markers;
    const sameArrivalPoint=(a,b)=>{
      if(!isMoving(a)&&!isMoving(b))return true;
      const facility=isMoving(a)?b:a;
      // The mapped road ends at a verified demo approach point, not the facility centroid.
      return facility.type==='hospital'&&facility.data.id===arrivalFacilityId&&
        L.latLng(a.lat,a.lng).distanceTo(L.latLng(b.lat,b.lng))<=20;
    };
    const groups=groupProviderMarkers(groupable,zoom,44,movingUnitId?sameArrivalPoint:undefined);
    const arrivalIds=groups.find(group=>group.members.length>1&&group.members.some(isMoving))?.members.map(marker=>marker.id);
    const arrivalKey=arrivalIds?.join('|')||'';
    useLayoutEffect(()=>{onMovingGroup(arrivalKey?arrivalKey.split('|'):null);},[arrivalKey,onMovingGroup]);
    return groups.map(group=>{
      if(group.members.some(isMoving))return null;
      const marker=group.members[0],selected=groupIncludesSelection(group,selectedMarker);
      const subdued=!group.members.some(member=>providerMarkerRelevant(member.type,member.data,selectedMarker,routes||[]));
      if(group.members.length>1)return <Marker key={group.id} position={[group.lat,group.lng]}
        title={`${group.members.length} nearby points`} alt={`${group.members.length} nearby points`} zIndexOffset={selected?350:220}
        icon={L.divIcon({html:markerGroupHtml(group.members.length,subdued),className:'bg-transparent border-0',iconSize:[44,44],iconAnchor:[22,22]})}
        eventHandlers={{click:()=>onOpenGroup(group.members.map(member=>member.id))}}/>;
      const {type,data}=marker;
      const label=type==='emergency'?`Request: ${data.display_id||data.id}`:type==='ambulance'?`Unit: ${data.call_sign||data.id}`:`Hospital: ${data.name||data.id}`;
      return <Marker key={marker.id} position={[marker.lat,marker.lng]} title={label+(type==='ambulance'&&data.liveDispatchVehicle?' · Live GPS':'')} alt={label+(type==='ambulance'&&data.liveDispatchVehicle?' · Live GPS':'')}
        zIndexOffset={type==='ambulance'&&data.liveDispatchVehicle?500:selected?350:type==='ambulance'?200:type==='emergency'?80:0}
        icon={createMarkerIcon(type,data,getPriorityColor,getStatusColor,selected,subdued)}
        eventHandlers={{click:()=>{closeGroup();onSelect(type,data);}}}/>;
    });
}
