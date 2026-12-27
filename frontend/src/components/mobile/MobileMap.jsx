import { NetworkMapSheet } from '../map/god-mode/NetworkMapSheet';
import React, {useRef, useLayoutEffect} from 'react';
import { MobileMapCanvas } from './mobile-map/MobileMapCanvas';
import { MobileMapChrome } from './mobile-map/MobileMapChrome';
import { MobileMapDetailSheet } from './mobile-map/MobileMapDetailSheet';
import { MobileDriverAssignmentSheet } from './mobile-map/MobileDriverAssignmentSheet';
import { useMobileMapController } from './mobile-map/useMobileMapController';
export const MobileMap = ({
  mapData, network, networkUnits, networkVisibility, changeVisibility, toggleLayer,
  setFilter, setSelectedMarker, closeSelectedMarker,
  refresh,
  userLocation,
  focusLocation,
  focusSource,
  locationStatus, demo, privateLocationView,
  mapLens,
  viewRadiusKm,
  mapProvider,
  mapStyles,
  allMarkers,
  activeRoutes,
  assignedAmbulance,
  driverAction,
  driverAssignment,
  driverFeedError,
  driverFeedLoading,
  driverHospitals,
  driverLocationRecorded,
  driverTracking,
  handleDriverAssignmentAction,
  handleEnableAssignmentAlerts,
  isDriverMode,
  notificationPermission,
  processedAmbulances,
  processedHospitals,
  filteredRequests,
  getPriorityColor,
  getStatusColor,
  routePrimaryColor,
  theme,
  isSwitchingMap,
  setMapProvider,
  setIsSwitchingMap,
  fallbackMap,
}) => {
  const hostRef=useRef(null);
  useLayoutEffect(()=>{
    const host=hostRef.current;
    if(!host?.closest('.standalone-map'))return;
    let frame=0;
    const observed=new Set();
    const update=()=>{
      const sheets=[...host.querySelectorAll('[data-app-map-sheet]')];
      for(const node of sheets)if(!observed.has(node)){observed.add(node);resize?.observe(node);}
      for(const node of observed)if(!host.contains(node)){resize?.unobserve(node);observed.delete(node);}
      const bottom=Math.max(0,...sheets.map(node=>node.offsetHeight+(parseFloat(getComputedStyle(node).bottom)||0)));
      if(bottom>0){
        const value=bottom+'px';
        if(host.style.getPropertyValue('--map-visible-inset')!==value)host.style.setProperty('--map-visible-inset',value);
      }else host.style.removeProperty('--map-visible-inset');
    };
    const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update);};
    const resize=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
    resize?.observe(host);
    const mutation=new MutationObserver(schedule);
    mutation.observe(host,{childList:true,subtree:true});
    update();
    window.addEventListener('app-map-sheet-settled',schedule);
    return()=>{cancelAnimationFrame(frame);resize?.disconnect();mutation.disconnect();window.removeEventListener('app-map-sheet-settled',schedule);host.style.removeProperty('--map-visible-inset');};
  },[]);
  const controller = useMobileMapController({
    allMarkers,
    mapData,
    refresh,
    setFilter,
    setSelectedMarker,
  });
  const { selectedMarker, showLayers } = mapData;
  return (
    <div ref={hostRef} className="app-map-mobile fixed inset-0 z-[20] bg-background overflow-hidden">
      <MobileMapCanvas
        activeRoutes={activeRoutes}
        allMarkers={allMarkers}
        fallbackMap={fallbackMap}
        filteredRequests={filteredRequests}
        focusLocation={focusLocation}
        getPriorityColor={getPriorityColor}
        getStatusColor={getStatusColor}
        isSwitchingMap={isSwitchingMap}
        mapProvider={mapProvider}
        mapStyles={mapStyles}
        processedAmbulances={processedAmbulances}
        processedHospitals={processedHospitals}
        routePrimaryColor={routePrimaryColor}
        selectedMarker={selectedMarker}
        setIsSwitchingMap={setIsSwitchingMap}
        setMapProvider={setMapProvider}
        setSelectedMarker={setSelectedMarker}
        showLayers={showLayers}
        theme={theme}
        userLocation={userLocation}
        viewRadiusKm={viewRadiusKm}
      />
      <MobileMapChrome
        activeRoutes={activeRoutes}
        controller={controller}
        focusSource={focusSource}
        isSwitchingMap={isSwitchingMap}
        locationStatus={locationStatus} demo={demo} privateLocationView={privateLocationView}
        mapData={mapData}
        mapLens={mapLens}
        toggleLayer={toggleLayer}
        driverMode={isDriverMode || Boolean(network)}
        records={privateLocationView ? [] : [
          ...(showLayers.emergencies ? filteredRequests.map(data=>({type:'emergency',data})) : []),
          ...(showLayers.hospitals ? processedHospitals.map(data=>({type:'hospital',data})) : []),
          ...(showLayers.ambulances ? processedAmbulances.map(data=>({type:'ambulance',data})) : []),
        ]}
        onSelectRecord={setSelectedMarker}
      />
      {network && <NetworkMapSheet network={network} units={networkUnits} visibility={networkVisibility} changeVisibility={changeVisibility} selectedMarker={selectedMarker} select={setSelectedMarker} privateLocationView={privateLocationView}/>}
      {isDriverMode ? (
        <MobileDriverAssignmentSheet
          assignedAmbulance={assignedAmbulance}
          driverAction={driverAction}
          driverAssignment={driverAssignment}
          driverFeedError={driverFeedError}
          driverFeedLoading={driverFeedLoading}
          driverLocationRecorded={driverLocationRecorded}
          driverTracking={driverTracking}
          notificationPermission={notificationPermission}
          onAssignmentAction={handleDriverAssignmentAction}
          onEnableAlerts={handleEnableAssignmentAlerts}
          hospitals={driverHospitals}
        />
      ) : (
        <MobileMapDetailSheet
          controller={network && selectedMarker?.type==='hospital' ? {...controller,selectedMarker:null} : controller}
          setSelectedMarker={setSelectedMarker} closeSelectedMarker={closeSelectedMarker}
        />
      )}
    </div>
  );
};
