import {MapRideMetricsIsland} from '../map/MapRideMetrics';
import { NetworkMapSheet } from '../map/god-mode/NetworkMapSheet';
import React, {useRef} from 'react';
import {useMapSheetViewport} from './mobile-map/useMapSheetViewport';
import { MobileMapCanvas } from './mobile-map/MobileMapCanvas';
import { MobileMapChrome } from './mobile-map/MobileMapChrome';
import { MobileMapDetailSheet } from './mobile-map/MobileMapDetailSheet';
import { MobileDriverAssignmentSheet } from './mobile-map/MobileDriverAssignmentSheet';
import { useMobileMapController } from './mobile-map/useMobileMapController';
export const MobileMap = ({
  mapData, network, networkUnits, networkVisibility, changeVisibility, toggleLayer,
  setFilter, setSelectedMarker, closeSelectedMarker,
  refresh,
  userLocation, focusLocation, focusSource,
  locationStatus, demo, privateLocationView, requestOperatorLocation,
  mapLens,
  viewRadiusKm,
  mapProvider, mapStyles,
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
  useMapSheetViewport(hostRef);
  const controller = useMobileMapController({
    allMarkers,
    mapData,
    refresh,
    setFilter,
    setSelectedMarker,
  });
  const { selectedMarker, showLayers } = mapData;
  return (
    <div ref={hostRef} data-map-driver-mode={isDriverMode || undefined} className="app-map-mobile fixed inset-0 z-[20] bg-background overflow-hidden">
      <MobileMapCanvas
        activeRoutes={activeRoutes} allMarkers={allMarkers}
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
        locationStatus={locationStatus} demo={demo} privateLocationView={privateLocationView} operatorLocation={userLocation} requestOperatorLocation={requestOperatorLocation}
        mapData={mapData} mapLens={mapLens}
        toggleLayer={toggleLayer}
        driverMode={isDriverMode || Boolean(network)}
        records={privateLocationView ? [] : [
          ...(showLayers.emergencies ? filteredRequests.map(data=>({type:'emergency',data})) : []),
          ...(showLayers.hospitals ? processedHospitals.map(data=>({type:'hospital',data})) : []),
          ...(showLayers.ambulances ? processedAmbulances.map(data=>({type:'ambulance',data})) : []),
        ]}
        onSelectRecord={setSelectedMarker}
      />
      <MapRideMetricsIsland compactDriverFallback={isDriverMode}/>
      {network && <NetworkMapSheet refresh={refresh} key={network.scopeKey} compactBrowse network={network} units={networkUnits} visibility={networkVisibility} changeVisibility={changeVisibility} selectedMarker={selectedMarker} select={setSelectedMarker} privateLocationView={privateLocationView}/>}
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
        <MobileMapDetailSheet networkDetail={Boolean(network)}
          controller={network && selectedMarker?.type==='hospital' ? {...controller,selectedMarker:null} : controller}
          setSelectedMarker={setSelectedMarker} closeSelectedMarker={closeSelectedMarker}
        />
      )}
    </div>
  );
};
