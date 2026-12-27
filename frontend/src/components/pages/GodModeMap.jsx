import React, { useMemo } from 'react';
import { LocateFixed } from 'lucide-react';
import { usePageFooter, usePageHeader, usePageShell } from '../../contexts/LayoutContext';
import { useNavigation } from '../../contexts/NavigationContext';
import { MobileMap } from '../mobile/MobileMap';
import { TabletMap } from '../tablet/TabletMap';
import {MapRideMetricsProvider} from '../map/MapRideMetrics';
import { MapFallback } from '../map';
import { MAP_VIEW_RADIUS_KM } from '../map/mapViewModel';
import { GodModeMapDesktop } from '../map/god-mode/GodModeMapDesktop';
import { useGodModeMapController } from '../map/god-mode/useGodModeMapController';
import { Button } from '../ui/button';
const GodModeMapContent = ({controller}) => {
  const {
    activeRoutes, closeSelectedMarker,
    allMarkers,
    network, networkUnits, networkVisibility, changeVisibility,
    assignedAmbulance,
    driverAction,
    driverAssignment,
    driverFeedError,
    driverFeedLoading,
    driverHospitals,
    driverLocationRecorded,
    driverTracking,
    filteredRequests,
    focus,
    focusLocation,
    getPriorityColor,
    getStatusColor,
    handleRouteRecenter,
    handleDriverAssignmentAction,
    handleEnableAssignmentAlerts,
    isDriverMode,
    isSwitchingMap,
    locationStatus, demo, privateLocationView, privateLocation,
    mapData,
    mapLens,
    mapProvider,
    mapStyles,
    notificationPermission,
    processedAmbulances,
    processedHospitals,
    refresh,
    routePrimaryColor,
    selectedMarker,
    setFilter,
    setIsSwitchingMap,
    setMapProvider,
    setSelectedMarker,
    showLayers,
    theme,
    toggleLayer,
    userLocation,
  } = controller;
  const { isPhone, isTablet, usesCompactNavigation } = useNavigation();
  const headerActions = useMemo(() => (usesCompactNavigation || isTablet ? null : (
    <Button variant="navbar"
      type="button"
      onClick={handleRouteRecenter}
      aria-busy={locationStatus === 'locating'}
    >
      <LocateFixed className="mr-2 h-4 w-4" />
      {privateLocationView ? 'Demo operations' : 'My location'}
    </Button>
  )), [handleRouteRecenter, isTablet, locationStatus, privateLocationView, usesCompactNavigation]);
  usePageHeader('Live Map', headerActions);
  usePageFooter(null, 'status', false);
  usePageShell({ bleed: true, hideFab: true });
  const fallbackMap = privateLocationView ? (
    <MapFallback userLocation={privateLocation} focusLocation={privateLocation} privateLocation />
  ) : (
    <MapFallback
      filteredRequests={filteredRequests}
      ambulances={processedAmbulances}
      hospitals={processedHospitals}
      activeRoutes={activeRoutes}
      showLayers={showLayers}
      userLocation={userLocation}
      focusLocation={focusLocation}
      viewRadiusKm={MAP_VIEW_RADIUS_KM}
      selectedMarker={selectedMarker}
      setSelectedMarker={setSelectedMarker}
    />
  );
  if (isPhone) {
    return (
      <MobileMap
        network={network} networkUnits={networkUnits} networkVisibility={networkVisibility} changeVisibility={changeVisibility}
        mapData={mapData}
        toggleLayer={toggleLayer}
        setFilter={setFilter}
        setSelectedMarker={setSelectedMarker} closeSelectedMarker={closeSelectedMarker}
        refresh={refresh}
        userLocation={userLocation}
        focusLocation={focusLocation}
        focusSource={focus.source}
        locationStatus={locationStatus} demo={demo} privateLocationView={privateLocationView}
        mapLens={mapLens}
        viewRadiusKm={MAP_VIEW_RADIUS_KM}
        mapProvider={mapProvider}
        mapStyles={mapStyles}
        allMarkers={allMarkers}
        activeRoutes={activeRoutes}
        assignedAmbulance={assignedAmbulance}
        driverAction={driverAction}
        driverAssignment={driverAssignment}
        driverFeedError={driverFeedError}
        driverFeedLoading={driverFeedLoading}
        driverHospitals={driverHospitals}
        driverLocationRecorded={driverLocationRecorded}
        driverTracking={driverTracking}
        handleDriverAssignmentAction={handleDriverAssignmentAction}
        handleEnableAssignmentAlerts={handleEnableAssignmentAlerts}
        isDriverMode={isDriverMode}
        notificationPermission={notificationPermission}
        processedAmbulances={processedAmbulances}
        processedHospitals={processedHospitals}
        filteredRequests={filteredRequests}
        getPriorityColor={getPriorityColor}
        getStatusColor={getStatusColor}
        routePrimaryColor={routePrimaryColor}
        theme={theme}
        isSwitchingMap={isSwitchingMap}
        setMapProvider={setMapProvider}
        setIsSwitchingMap={setIsSwitchingMap}
        fallbackMap={fallbackMap}
      />
    );
  }
  if (isTablet) {
    return <TabletMap controller={controller} fallbackMap={fallbackMap} />;
  }
  return <GodModeMapDesktop controller={controller} fallbackMap={fallbackMap} />;
};
export const GodModeMap = () => {
  const controller=useGodModeMapController();
  return <MapRideMetricsProvider routes={controller.activeRoutes} request={controller.routeEmergency} provider={controller.mapProvider} demo={controller.demo}><GodModeMapContent controller={controller}/></MapRideMetricsProvider>;
};
