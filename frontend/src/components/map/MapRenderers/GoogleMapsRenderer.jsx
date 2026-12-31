import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Map } from '@vis.gl/react-google-maps';
import {GoogleReplayMotion} from './GoogleReplayMotion';
import {useMapRouteNotice} from './useMapRouteNotice';
import {GoogleMapProvider} from './google-maps/GoogleMapProviderGuard';
import {startForegroundLoadWindow} from './google-maps/foregroundLoadWindow';
import {groupIncludesSelection,providerMarkerRelevant} from '../MarkerIcons/providerMarkerGroups';
import {usePickupCollision} from '../MarkerIcons/usePickupCollision';
import {useProviderMarkerGrouping} from '../MarkerIcons/useProviderMarkerGrouping';
import {MapGroupChooser} from '../MarkerIcons/MapGroupChooser';
import { MapPerspectiveControl } from './google-maps/MapPerspectiveControl';
import { GoogleMapsMapRefiner } from '../MapRefiner/GoogleMapsRefiner';
import { GoogleMapsSmartRoute } from '../MapRefiner/GoogleMapsSmartRoute';
import {useMapRideMetricReporter} from '../MapRideMetrics';
import {useRoutedCameraGeometry} from '../MapRefiner/useRoutedCameraGeometry';
import {
  AmbulanceMarkerLayer, ProviderGroupMarker, EmergencyMarkerLayer, HospitalMarkerLayer, UserLocationMarker,
} from './google-maps/GoogleMapMarkerLayers';
import { GOOGLE_MAPS_API_KEY, GOOGLE_MAP_ID, LAGOS_CENTER, getRouteStrokeOptions } from './google-maps/presentation';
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
  routePrimaryColor, setSelectedMarker, selectedMarker,
  fallback,
  onUnavailable,
}) => {
  const useCloudMapStyling = Boolean(GOOGLE_MAP_ID), reportMetrics=useMapRideMetricReporter();
  const [tilesReady, setTilesReady] = useState(false);
  const replayRoute=activeRoutes.find(route=>route.motion);
  const {visible,groupIds,groups,singles,setGroupIds,closeGroup,onIdle,vehicle,arrivalGroup}=useProviderMarkerGrouping({requests:filteredRequests,ambulances,hospitals,showLayers,replay:replayRoute?.motion});
  const collisionRoot=useRef(null);
  const livePickupId=ambulances?.find(unit=>unit.liveDispatchVehicle)?.current_call;
  const replayPickupId=replayRoute&&!replayRoute.motion.preview?replayRoute.motion.requestId:null;
  const pickupId=replayPickupId||livePickupId;
  usePickupCollision(collisionRoot,pickupId,showLayers.ambulances&&showLayers.emergencies);
  const isRelevant=(type,data)=>providerMarkerRelevant(type,data,selectedMarker,activeRoutes);
  const selectMarker=marker=>{closeGroup();setSelectedMarker?.(marker);};
  const [routeStates,setRouteStates]=useState({});
  const {cameraRoutes,reportGeometry}=useRoutedCameraGeometry(activeRoutes);
  const reportRouteState=useCallback((id,state)=>setRouteStates(previous=>previous[id]===state?previous:{...previous,[id]:state}),[]);
  const hasPreview=activeRoutes.some(route=>!route.motion&&(!route.routable || !['road','stale-road'].includes(routeStates[route.id])));
  const hasStaleRoad=activeRoutes.some(route=>route.routable&&routeStates[route.id]==='stale-road');
  const hasPlannedRoad=activeRoutes.some(route=>route.routable&&route.state!=='active'&&routeStates[route.id]==='road');
  useMapRouteNotice(tilesReady?(hasPreview?"Direct connection · not a driving route":hasStaleRoad?"Last calculated route · refresh unavailable":hasPlannedRoad?"Road estimate · planned connection":null):null);
  const failed = useRef(false), unavailableRef = useRef(onUnavailable);
  unavailableRef.current = onUnavailable;
  const fail = useCallback(() => {
    if (failed.current) return;
    failed.current = true;
    unavailableRef.current?.();
  }, []);
  useEffect(() => {
    if (!GOOGLE_MAPS_API_KEY) { fail(); return; }
    if (tilesReady) return;
    return startForegroundLoadWindow(fail);
  }, [fail, tilesReady]);
  if (!GOOGLE_MAPS_API_KEY) {
    return fallback || (
      <div className="flex h-full w-full items-center justify-center bg-background text-sm font-medium text-muted-foreground">
        Map provider unavailable
      </div>
    );
  }
  return (
    <div ref={collisionRoot} className="relative h-full w-full" data-google-basemap={tilesReady ? 'ready' : 'loading'}>
    <GoogleMapProvider apiKey={GOOGLE_MAPS_API_KEY} libraries={useCloudMapStyling ? ['marker'] : []} onUnavailable={fail}>
      <Map
        {...(GOOGLE_MAP_ID ? { mapId: GOOGLE_MAP_ID } : {})}
        defaultCenter={focusLocation || LAGOS_CENTER}
        defaultZoom={12}
        onIdle={onIdle}
        onDragstart={closeGroup}
        className="w-full h-full"
        gestureHandling="greedy"
        renderingType={useCloudMapStyling ? "VECTOR" : "RASTER"}
        onTilesLoaded={() => setTilesReady(true)}
        disableDefaultUI
        {...(useCloudMapStyling ? {} : { styles: mapStyles })}
        backgroundColor={theme === 'dark' ? '#141414' : '#F6F6F6'}
        defaultTilt={0}
      >
        {useCloudMapStyling && <MapPerspectiveControl />}
        <GoogleMapsMapRefiner
          focusLocation={focusLocation || LAGOS_CENTER}
          radiusKm={viewRadiusKm}
          selection={selectedMarker?.type==="ambulance"?{...selectedMarker,data:ambulances?.find(unit=>unit.id===selectedMarker.data?.id)||selectedMarker.data}:selectedMarker} routes={cameraRoutes} points={[...(showLayers.emergencies?filteredRequests||[]:[]),...(showLayers.ambulances?ambulances||[]:[]),...(showLayers.hospitals?hospitals||[]:[])]}
          styles={useCloudMapStyling ? null : mapStyles}
        />
        {replayRoute&&<GoogleReplayMotion route={replayRoute} vehicle={vehicle?.data}
          onSelect={()=>arrivalGroup?setGroupIds([vehicle.id,...arrivalGroup.members.map(point=>point.id)]):vehicle&&selectMarker({type:'ambulance',data:vehicle.data})}/>}
        {activeRoutes.filter(route=>!route.motion).map((route) => (
          <GoogleMapsSmartRoute
            key={JSON.stringify([route.id,route.scope,route.state])}
            trafficAware={route.state === 'active'}
            liveUntil={route.liveUntil}
            accuracy={route.accuracy}
            onRouteState={state=>reportRouteState(route.id,state)}
            onGeometry={value=>reportGeometry(route.id,value)}
            onMetrics={value=>reportMetrics?.(route.id,value && {...value,scope:route.scope})}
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
            canUseAdvancedMarkers={useCloudMapStyling}
            getPriorityColor={getPriorityColor}
            requests={singles.filter(marker=>marker.type==='emergency').map(marker=>marker.data)}
            selectedMarker={selectedMarker} isRelevant={isRelevant}
            setSelectedMarker={selectMarker}
          />
        )}
        {showLayers.ambulances && (
          <AmbulanceMarkerLayer
            ambulances={singles.filter(marker=>marker.type==='ambulance').map(marker=>marker.data)}
            canUseAdvancedMarkers={useCloudMapStyling}
            selectedMarker={selectedMarker} isRelevant={isRelevant}
            setSelectedMarker={selectMarker}
          />
        )}
        {showLayers.hospitals && (
          <HospitalMarkerLayer
            canUseAdvancedMarkers={useCloudMapStyling}
            hospitals={singles.filter(marker=>marker.type==='hospital').map(marker=>marker.data)}
            selectedMarker={selectedMarker} isRelevant={isRelevant}
            setSelectedMarker={selectMarker}
          />
        )}
        {groups.filter(group=>group.members.length>1).map(group=><ProviderGroupMarker key={group.id} group={group} canUseAdvancedMarkers={useCloudMapStyling} selected={groupIncludesSelection(group,selectedMarker)} subdued={!group.members.some(member=>isRelevant(member.type,member.data))} onClick={()=>setGroupIds(group.members.map(marker=>marker.id))}/>)}
        <UserLocationMarker canUseAdvancedMarkers={useCloudMapStyling} userLocation={userLocation}/>
      </Map>
    </GoogleMapProvider>
    <MapGroupChooser ids={groupIds} markers={visible} onClose={closeGroup} onSelect={(type,data)=>selectMarker({type,data})}/>
    </div>
  );
};
