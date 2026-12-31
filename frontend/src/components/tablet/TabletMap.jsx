import {MapRideMetricsIsland} from '../map/MapRideMetrics';
import { MobileMapDetailSheet } from '../mobile/mobile-map/MobileMapDetailSheet';
import { NetworkMapSheet } from '../map/god-mode/NetworkMapSheet';
import React from 'react';
import { AlertTriangle } from 'lucide-react';
import {
  GoogleMapsRenderer,
  LeafletMapRenderer,
  MapErrorBoundary,
  MapLayerControls,
  MapLoadingState,
  MapViewportSummary,
  MarkerDetailPanel,
} from '../map';
import { DEFAULT_MAP_CENTER, MAP_VIEW_RADIUS_KM } from '../map/mapViewModel';
import { DriverAssignmentCard } from '../map/god-mode/DriverAssignmentCard';
import { TabletPageShell } from './TabletPageShell';
import { MapFloatingControls } from '../map/MapFloatingControls';

export const TabletMap = ({ controller, fallbackMap }) => {
  const {
    activeRoutes,
    closeSelectedMarker,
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
    handleDriverAssignmentAction,
    handleRouteRecenter,
    hasMapPoints,
    isDriverMode,
    isSwitchingMap,
    loading,
    locationStatus, demo, privateLocationView, requestOperatorLocation,
    mapLens,
    mapProvider,
    mapStyles,
    processedAmbulances,
    processedHospitals,
    refresh,
    routePrimaryColor,
    selectedMarker,
    setSelectedMarker,
    showLayers,
    switchToBackupMap,
    retryPrimaryMap,
    theme,
    toggleLayer,
    userLocation,
  } = controller;

  return (
    <TabletPageShell mode="full">
      <section className="app-map-desktop relative h-full min-h-0 overflow-hidden bg-background" data-tablet-map>
        {loading && !hasMapPoints && !isSwitchingMap && <MapLoadingState />}

        {isSwitchingMap && (
          <div className="absolute inset-0 z-[450] flex flex-col items-center justify-center bg-background/82 px-8 text-center backdrop-blur-sm">
            <AlertTriangle className="h-10 w-10 text-amber-600 dark:text-amber-200" />
            <p className="mt-4 text-base font-semibold text-foreground">Changing map provider</p>
            <p className="mt-1 text-sm text-muted-foreground">Your map view will return in a moment.</p>
          </div>
        )}

        {['private', 'limited'].includes(mapProvider) ? fallbackMap : mapProvider === 'google' ? (
          <MapErrorBoundary fallback={fallbackMap} onError={switchToBackupMap}>
            <GoogleMapsRenderer

              theme={theme}
              mapStyles={mapStyles}
              userLocation={userLocation}
              focusLocation={focusLocation}
              viewRadiusKm={MAP_VIEW_RADIUS_KM}
              allMarkers={allMarkers}
              activeRoutes={activeRoutes}
              showLayers={showLayers}
              filteredRequests={filteredRequests}
              ambulances={processedAmbulances}
              hospitals={processedHospitals}
              getPriorityColor={getPriorityColor}
              getStatusColor={getStatusColor}
              routePrimaryColor={routePrimaryColor}
              setSelectedMarker={setSelectedMarker}
              selectedMarker={selectedMarker}
              fallback={fallbackMap}
              onUnavailable={switchToBackupMap}
            />
          </MapErrorBoundary>
        ) : (
          <LeafletMapRenderer
              onRetryPrimary={retryPrimaryMap}
              selectedMarker={selectedMarker}
            center={focusLocation || DEFAULT_MAP_CENTER}
            zoom={12}
            emergencies={filteredRequests}
            ambulances={processedAmbulances}
            hospitals={processedHospitals}
            routes={activeRoutes}
            userLocation={userLocation}
            focusLocation={focusLocation}
            viewRadiusKm={MAP_VIEW_RADIUS_KM}
            markers={allMarkers}
            showLayers={showLayers}
            onMarkerClick={(type, data) => setSelectedMarker({ type, data })}
            getStatusColor={getStatusColor}
            getPriorityColor={getPriorityColor}
            theme={theme}
            fallback={fallbackMap}
          />
        )}

        {isDriverMode ? (
          <DriverAssignmentCard
            assignedAmbulance={assignedAmbulance}
            driverAction={driverAction}
            driverAssignment={driverAssignment}
            driverFeedError={driverFeedError}
            driverFeedLoading={driverFeedLoading}
            driverLocationRecorded={driverLocationRecorded}
            driverTracking={driverTracking}
            onAssignmentAction={handleDriverAssignmentAction}
            hospitals={driverHospitals}
          />
        ) : network ? <NetworkMapSheet key={network.scopeKey} compactBrowse network={network} units={networkUnits} visibility={networkVisibility} changeVisibility={changeVisibility} selectedMarker={selectedMarker} select={setSelectedMarker} privateLocationView={privateLocationView}/> : !selectedMarker && (
          <MapViewportSummary
            lens={mapLens}
            locationStatus={locationStatus} demo={demo} privateLocationView={privateLocationView}
            focusSource={focus.source}
            routeCount={activeRoutes.length}
          />
        )}

        {network && selectedMarker && selectedMarker.type!=='hospital' && <MobileMapDetailSheet networkDetail controller={controller}
          setSelectedMarker={setSelectedMarker} closeSelectedMarker={closeSelectedMarker}/>}
        <MapFloatingControls demo={demo} operatorLocation={userLocation} operatorStatus={locationStatus} requestOperatorLocation={requestOperatorLocation} onRefresh={refresh} onLocate={handleRouteRecenter} refreshing={loading} locating={locationStatus==='locating'} privateLocationView={privateLocationView}>
          {!isDriverMode && !network && <MapLayerControls showLayers={showLayers} setShowLayers={toggleLayer} />}
        </MapFloatingControls>

        <div className="map-wide-detail-rail">
          <MapRideMetricsIsland compactDriverFallback={isDriverMode}/>
          <MarkerDetailPanel
            replayRequestId={controller.replay?.requestId}
            selectedMarker={network ? null : selectedMarker}
            setSelectedMarker={setSelectedMarker}
            closeSelectedMarker={closeSelectedMarker}
            onRefresh={refresh}
          />
        </div>
      </section>
    </TabletPageShell>
  );
};

export default TabletMap;
