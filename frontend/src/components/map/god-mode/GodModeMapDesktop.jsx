import { NetworkMapSheet } from './NetworkMapSheet';
import React from 'react';
import { motion } from 'framer-motion';
import { AlertTriangle, Navigation, RefreshCw } from 'lucide-react';
import {
  GoogleMapsRenderer,
  LeafletMapRenderer,
  MapErrorBoundary,
  MapLayerControls,
  MapLoadingState,
  MapViewportSummary,
  MarkerDetailPanel,
} from '..';
import { DEFAULT_MAP_CENTER, MAP_VIEW_RADIUS_KM } from '../mapViewModel';
import { DriverAssignmentCard } from './DriverAssignmentCard';

export function GodModeMapDesktop({ controller, fallbackMap }) {
  const {
    activeRoutes,
    closeSelectedMarker,
    allMarkers,
    network, networkUnits,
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
    locationStatus, demo, privateLocationView,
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
    theme,
    toggleLayer,
    userLocation,
  } = controller;

  return (
    <div className="app-map-desktop relative h-[calc(100dvh-4rem)] min-h-[34rem] overflow-hidden bg-background">
      <div className="absolute inset-0">
        <div className="absolute inset-0 overflow-hidden bg-background">
          {loading && !hasMapPoints && !isSwitchingMap && <MapLoadingState />}
          {isSwitchingMap && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm">
              <AlertTriangle className="mb-4 h-12 w-12 animate-bounce text-destructive" />
              <h3 className="mb-2 text-xl font-semibold">Map Error Detected</h3>
              <p className="text-muted-foreground">Switching to backup provider...</p>
            </div>
          )}

          {['private', 'limited'].includes(mapProvider) ? fallbackMap : mapProvider === 'google' ? (
            <MapErrorBoundary fallback={fallbackMap} onError={() => switchToBackupMap()}>
              <GoogleMapsRenderer
                key={theme}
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
          ) : network ? <NetworkMapSheet network={network} units={networkUnits} selectedMarker={selectedMarker} select={setSelectedMarker} privateLocationView={privateLocationView}/> : !selectedMarker && (
            <MapViewportSummary
              lens={mapLens}
              locationStatus={locationStatus} demo={demo} privateLocationView={privateLocationView}
              focusSource={focus.source}
              routeCount={activeRoutes.length}
            />
          )}

          <div className="absolute top-5 right-6 z-[100] flex flex-col items-end gap-3">
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={(event) => {
                event.stopPropagation();
                refresh();
              }}
              className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-button chrome-glass transition-all hover:bg-card/80"
              title="Refresh map"
              aria-label="Refresh map"
              aria-busy={loading}
            >
              <RefreshCw size={20} className={`${loading ? 'animate-spin' : ''} text-foreground/70`} />
            </motion.button>

            {!isDriverMode && !network && (
              <MapLayerControls showLayers={showLayers} setShowLayers={toggleLayer} />
            )}

            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={(event) => {
                event.stopPropagation();
                handleRouteRecenter();
              }}
              aria-busy={locationStatus === 'locating'}
              className="pointer-events-auto flex h-12 w-12 items-center justify-center rounded-button chrome-glass transition-all hover:bg-card/80"
              title={privateLocationView ? 'Return to Demo operations' : 'My location'}
              aria-label={privateLocationView ? 'Return to Demo operations' : 'My location'}
            >
              <Navigation size={20} className="text-foreground/60" />
            </motion.button>
          </div>
        </div>

        <MarkerDetailPanel
          selectedMarker={network && selectedMarker?.type==='hospital' ? null : selectedMarker}
          setSelectedMarker={setSelectedMarker}
          closeSelectedMarker={closeSelectedMarker}
          onRefresh={refresh}
        />
      </div>
    </div>
  );
}
