import React, { useCallback, useEffect, useRef, useState } from 'react';
import { APIProvider, Map } from '@vis.gl/react-google-maps';
import { MapPerspectiveControl } from './google-maps/MapPerspectiveControl';
import { GoogleMapsMapRefiner } from '../MapRefiner/GoogleMapsRefiner';
import { GoogleMapsSmartRoute } from '../MapRefiner/GoogleMapsSmartRoute';
import {
  AmbulanceMarkerLayer,
  EmergencyMarkerLayer,
  HospitalMarkerLayer,
  UserLocationMarker,
} from './google-maps/GoogleMapMarkerLayers';
import {
  GOOGLE_MAPS_API_KEY,
  GOOGLE_MAP_ID,
  LAGOS_CENTER,
  getRouteStrokeOptions,
} from './google-maps/presentation';
export const GoogleMapsRenderer = ({
  theme,
  mapStyles,
  userLocation,
  focusLocation,
  viewRadiusKm,
  allMarkers: _allMarkers,
  activeRoutes,
  showLayers,
  filteredRequests,
  ambulances,
  hospitals,
  getPriorityColor,
  getStatusColor: _getStatusColor,
  routePrimaryColor,
  setSelectedMarker,
  selectedMarker,
  fallback,
  onUnavailable,
}) => {
  const [tilesReady, setTilesReady] = useState(false);
  const [routeStates,setRouteStates]=useState({});
  const [geometry,setGeometry]=useState({});
  const reportGeometry=useCallback((id,value)=>setGeometry(previous=>previous[id]===value?previous:{...previous,[id]:value}),[]);
  const cameraRoutes=activeRoutes.map(route=>{
    const road=geometry[route.id];
    return road?.destination?.join(',')===route.positions[1]?.join(',')&&road.positions?.length
      ? {...route,positions:[...road.positions,...route.positions]}:route;
  });
  const reportRouteState=useCallback((id,state)=>setRouteStates(previous=>previous[id]===state?previous:{...previous,[id]:state}),[]);
  const hasPreview=activeRoutes.some(route=>!route.routable || !['road','stale-road'].includes(routeStates[route.id]));
  const hasStaleRoad=activeRoutes.some(route=>route.routable&&routeStates[route.id]==='stale-road');
  const hasPlannedRoad=activeRoutes.some(route=>route.routable&&route.state!=='active'&&routeStates[route.id]==='road');
  const failed = useRef(false);
  const unavailableRef = useRef(onUnavailable);
  unavailableRef.current = onUnavailable;
  const fail = useCallback(() => {
    if (failed.current) return;
    failed.current = true;
    unavailableRef.current?.();
  }, []);
  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY) { fail(); return; }
    if (tilesReady) return;
    const timer = setTimeout(fail, 12000);
    return () => clearTimeout(timer);
  }, [fail, tilesReady]);
  if (!GOOGLE_MAPS_API_KEY) {
    return fallback || (
      <div className="flex h-full w-full items-center justify-center bg-background text-sm font-medium text-muted-foreground">
        Map provider unavailable
      </div>
    );
  }
  const useCloudMapStyling = Boolean(GOOGLE_MAP_ID);
  const canUseAdvancedMarkers = useCloudMapStyling;
  return (
    <div className="relative h-full w-full" data-google-basemap={tilesReady ? 'ready' : 'loading'}>
    <APIProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={canUseAdvancedMarkers ? ['marker'] : []} onError={fail}>
      <Map
        {...(GOOGLE_MAP_ID ? { mapId: GOOGLE_MAP_ID } : {})}
        defaultCenter={focusLocation || LAGOS_CENTER}
        defaultZoom={12}
        className="w-full h-full"
        gestureHandling="greedy"
        renderingType={useCloudMapStyling ? "VECTOR" : "RASTER"}
        onTilesLoaded={() => setTilesReady(true)}
        disableDefaultUI
        {...(useCloudMapStyling ? {} : { styles: mapStyles })}
        backgroundColor={theme === 'dark' ? '#0b0f1a' : '#f8fafc'}
        defaultTilt={0}
      >
        {useCloudMapStyling && <MapPerspectiveControl />}
        <GoogleMapsMapRefiner
          focusLocation={focusLocation || LAGOS_CENTER}
          radiusKm={viewRadiusKm}
          selection={selectedMarker?.type==="ambulance"?{...selectedMarker,data:ambulances?.find(unit=>unit.id===selectedMarker.data?.id)||selectedMarker.data}:selectedMarker} routes={cameraRoutes} points={[...(showLayers.emergencies?filteredRequests||[]:[]),...(showLayers.ambulances?ambulances||[]:[]),...(showLayers.hospitals?hospitals||[]:[])]}
          styles={useCloudMapStyling ? null : mapStyles}
        />
        {activeRoutes.map((route) => (
          <GoogleMapsSmartRoute
            key={route.id}
            onRouteState={state=>reportRouteState(route.id,state)}
            onGeometry={value=>reportGeometry(route.id,value)}
            start={{ lat: route.positions[0][0], lng: route.positions[0][1] }}
            end={{ lat: route.positions[1][0], lng: route.positions[1][1] }}
            routable={route.routable}
            previewOptions={getRouteStrokeOptions({...route,color:route.color || routePrimaryColor,dashed:true,weight:2,dashGap:24,opacity:.62})}
            options={getRouteStrokeOptions({
              ...route, color: route.color || routePrimaryColor,
            })}
          />
        ))}
        {showLayers.emergencies && (
          <EmergencyMarkerLayer
            canUseAdvancedMarkers={canUseAdvancedMarkers}
            getPriorityColor={getPriorityColor}
            requests={filteredRequests}
            selectedMarker={selectedMarker}
            setSelectedMarker={setSelectedMarker}
          />
        )}
        {showLayers.ambulances && (
          <AmbulanceMarkerLayer
            ambulances={ambulances}
            canUseAdvancedMarkers={canUseAdvancedMarkers}
            selectedMarker={selectedMarker}
            setSelectedMarker={setSelectedMarker}
          />
        )}
        {showLayers.hospitals && (
          <HospitalMarkerLayer
            canUseAdvancedMarkers={canUseAdvancedMarkers}
            hospitals={hospitals}
            selectedMarker={selectedMarker}
            setSelectedMarker={setSelectedMarker}
          />
        )}
        <UserLocationMarker
          canUseAdvancedMarkers={canUseAdvancedMarkers}
          userLocation={userLocation}
        />
      </Map>
    </APIProvider>
    {(hasPreview||hasStaleRoad||hasPlannedRoad) && <div className="absolute bottom-7 left-4 z-[3] rounded-button chrome-glass px-3 py-2 text-xs font-medium" role="status">{hasPreview?'Dotted line · direct connection':hasStaleRoad?'Last calculated route · refresh unavailable':'Road estimate · planned connection'}</div>}
    </div>
  );
};
