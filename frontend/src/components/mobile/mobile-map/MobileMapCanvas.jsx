import React from 'react';
import { Loader2 } from 'lucide-react';
import {
  GoogleMapsRenderer,
  LeafletMapRenderer,
  MapErrorBoundary,
  MapFallback,
} from '../../map';
import { GOOGLE_MAPS_API_KEY } from '../../map/MapRenderers/google-maps/presentation';
import { useNavigation } from '../../../contexts/NavigationContext';

export const MobileMapCanvas = ({
  activeRoutes,
  allMarkers,
  fallbackMap,
  filteredRequests,
  focusLocation,
  getPriorityColor,
  getStatusColor,
  isSwitchingMap,
  mapProvider,
  mapStyles,
  processedAmbulances,
  processedHospitals,
  routePrimaryColor,
  selectedMarker,
  setIsSwitchingMap,
  setMapProvider,
  setSelectedMarker,
  showLayers,
  theme,
  userLocation,
  viewRadiusKm,
}) => {
  const { usesCompactNavigation } = useNavigation();

  return (
    <div className="absolute inset-0 pt-12">
      {isSwitchingMap && (
        <div
          className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-background/80 backdrop-blur-sm"
          role="status"
          aria-live="polite"
        >
          <Loader2 className="mb-3 h-8 w-8 animate-spin text-foreground/70" />
          <h3 className="text-sm font-semibold">Switching map</h3>
        </div>
      )}

      <div
        className="app-map-canvas absolute inset-x-0 top-0"
        style={{ bottom: usesCompactNavigation ? 'var(--total-bottom-clearance)' : '0px' }}
      >
        <MapErrorBoundary
          key={mapProvider}
          fallback={fallbackMap || (
            <MapFallback
              filteredRequests={filteredRequests}
              ambulances={processedAmbulances}
              hospitals={processedHospitals}
              activeRoutes={activeRoutes}
              showLayers={showLayers}
              userLocation={userLocation}
              focusLocation={focusLocation}
              viewRadiusKm={viewRadiusKm}
              selectedMarker={selectedMarker}
              setSelectedMarker={setSelectedMarker}
            />
          )}
          onError={() => {
            if (!isSwitchingMap) {
              setMapProvider(mapProvider === 'google' ? 'leaflet' : 'limited');
              setIsSwitchingMap(false);
            }
          }}
        >
          {['private', 'limited'].includes(mapProvider) ? fallbackMap : mapProvider === 'google' ? (
            <GoogleMapsRenderer

              theme={theme}
              mapStyles={mapStyles}
              userLocation={userLocation}
              focusLocation={focusLocation}
              viewRadiusKm={viewRadiusKm}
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
              onUnavailable={() => setMapProvider('leaflet')}
              fallback={fallbackMap || (
                <MapFallback
                  filteredRequests={filteredRequests}
                  ambulances={processedAmbulances}
                  hospitals={processedHospitals}
                  activeRoutes={activeRoutes}
                  showLayers={showLayers}
                  userLocation={userLocation}
                  focusLocation={focusLocation}
                  viewRadiusKm={viewRadiusKm}
                  selectedMarker={selectedMarker}
                  setSelectedMarker={setSelectedMarker}
                />
              )}
            />
          ) : (
            <LeafletMapRenderer
              onRetryPrimary={GOOGLE_MAPS_API_KEY ? () => setMapProvider('google') : undefined}
              selectedMarker={selectedMarker}
              center={focusLocation}
              zoom={12}
              emergencies={filteredRequests}
              ambulances={processedAmbulances}
              hospitals={processedHospitals}
              routes={activeRoutes}
              userLocation={userLocation}
              focusLocation={focusLocation}
              viewRadiusKm={viewRadiusKm}
              markers={allMarkers}
              showLayers={showLayers}
              onMarkerClick={(type, data) => setSelectedMarker({ type, data })}
              getStatusColor={getStatusColor}
              getPriorityColor={getPriorityColor}
              theme={theme}
              fallback={fallbackMap}
            />
          )}
        </MapErrorBoundary>
      </div>
    </div>
  );
};
