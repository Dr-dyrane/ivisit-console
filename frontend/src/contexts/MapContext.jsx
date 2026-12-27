import React, { createContext, useContext, useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {getMapRecordReturn} from '../app/mapRecordReturn';
import { supabaseMapService } from '../services/supabaseMapService';
import { toast } from 'sonner';
import { useAuth } from './AuthContext';
import { getOperationalReadScope } from '../utils/operationalReadScope';
import { subscribeDemoStateChanged } from '../demo/demoStateChange';

const MapContext = createContext();
const isMapPath = (pathname = '') => pathname === '/map' || pathname.startsWith('/map/');
const MARKER_COLLECTION_BY_TYPE = {
  emergency: 'emergencyRequests',
  ambulance: 'ambulances',
  hospital: 'hospitals',
};

const getMarkerIdentity = (marker) => {
  const id = marker?.id || marker?.data?.id;
  return marker?.type && id ? { type: marker.type, id } : null;
};

const resolveSelectedMarker = (selection, data) => {
  const collectionKey = MARKER_COLLECTION_BY_TYPE[selection?.type];
  const collection = collectionKey ? data?.[collectionKey] : null;
  const currentRecord = Array.isArray(collection)
    ? collection.find((record) => record?.id === selection.id)
    : null;

  return currentRecord ? { type: selection.type, data: currentRecord } : null;
};

export const useMapContext = () => {
  const context = useContext(MapContext);
  if (!context) {
    throw new Error('useMapContext must be used within MapProvider');
  }
  return context;
};

export const MapProvider = ({ children }) => {
  const { user, profile } = useAuth();
  const scope = getOperationalReadScope(user, profile);
  return <MapScopeProvider key={scope}>{children}</MapScopeProvider>;
};

const MapScopeProvider = ({ children }) => {
  const requestGeneration = React.useRef(0);
  const location = useLocation();
  const mapRouteActive = isMapPath(location.pathname) || Boolean(getMapRecordReturn(location));
  const [hasAttemptedRouteLoad, setHasAttemptedRouteLoad] = useState(false);
  const [mapData, setMapData] = useState({
    emergencyRequests: [],
    ambulances: [],
    hospitals: [],
    // PULLBACK NOTE: Changed defaults from false to true for better UX
    // OLD: showLayers: { emergencies: false, ambulances: true, hospitals: false }
    // NEW: showLayers: { emergencies: true, ambulances: true, hospitals: true }
    showLayers: { emergencies: true, ambulances: true, hospitals: true },
    filter: 'all',
    loading: false,
    selectedMarker: null,
    parentMarker: null,
    error: null,
    sourceState: {
      emergencies: { ready: false, partial: false, limit: 100 },
      ambulances: { ready: false, partial: false, limit: 1000 },
      hospitals: { ready: false, partial: false, limit: 1000 },
    },
  });

  const initializeMapData = React.useCallback(async ({ shouldCommit = () => true, showLoading = true } = {}) => {
    const generation = ++requestGeneration.current;
    const isLatest = () => shouldCommit() && requestGeneration.current === generation;
    try {
      if (showLoading) setMapData(prev => ({ ...prev, loading: true }));
      const { emergencies, ambulances, hospitals, sourceState } = await supabaseMapService.fetchInitialMapData({ quiet: true });
      const failedSources = Object.entries(sourceState || {})
        .filter(([, state]) => !state?.ready)
        .map(([source]) => source);

      if (isLatest()) {
        setHasAttemptedRouteLoad(true);
        setMapData(prev => ({
          ...prev,
          emergencyRequests: emergencies,
          ambulances: ambulances,
          hospitals: hospitals,
          sourceState,
          loading: false,
          error: failedSources.length
            ? new Error('Some live map data did not load.')
            : null,
        }));
        return failedSources.length === 0;
      }
      return false;
    } catch (error) {
      console.error("Failed to initialize map data:", error);
      if (isLatest()) {
        setHasAttemptedRouteLoad(true);
        setMapData(prev => ({ ...prev, loading: false, error,
          sourceState: Object.fromEntries(Object.entries(prev.sourceState || {}).map(([key, value]) => [key, { ...value, ready: false }])),
        }));
      }
      return false;
    }
  }, []);

  // Map data is route-owned. Keep it asleep until the live map is visible.
  useEffect(() => {
    let mounted = true;
    const subscriptions = [];
    let refreshTimer = null;

    if (!mapRouteActive) {
      setHasAttemptedRouteLoad(false);
      setMapData(prev => (
        prev.loading || prev.error || prev.selectedMarker || prev.parentMarker
          ? { ...prev, loading: false, error: null, selectedMarker:null, parentMarker:null }
          : prev
      ));
      return () => {
        mounted = false;
        requestGeneration.current += 1;
      };
    }

    initializeMapData({ shouldCommit: () => mounted });

    const scheduleScopedRefresh = () => {
      if (!mounted) return;
      if (refreshTimer) window.clearTimeout(refreshTimer);
      refreshTimer = window.setTimeout(() => {
        initializeMapData({ shouldCommit: () => mounted, showLoading: false });
      }, 250);
    };

    subscriptions.push(supabaseMapService.subscribeToEmergencies(scheduleScopedRefresh));
    subscriptions.push(supabaseMapService.subscribeToAmbulances(scheduleScopedRefresh));
    subscriptions.push(supabaseMapService.subscribeToHospitals(scheduleScopedRefresh));
    subscriptions.push(subscribeDemoStateChanged(scheduleScopedRefresh));

    return () => {
      mounted = false;
        requestGeneration.current += 1;
      if (refreshTimer) window.clearTimeout(refreshTimer);
      subscriptions.forEach(unsub => {
        if (typeof unsub === 'function') unsub();
      });
    };
  }, [initializeMapData, mapRouteActive]);

  const refreshMapData = React.useCallback(() => {
    if (!mapRouteActive) {
      setMapData(prev => (
        prev.loading || prev.error
          ? { ...prev, loading: false, error: null }
          : prev
      ));
      return Promise.resolve(false);
    }

    return initializeMapData();
  }, [initializeMapData, mapRouteActive]);

  const selectedMarker = React.useMemo(() => (
    resolveSelectedMarker(mapData.selectedMarker, mapData)
  ), [mapData]);
  const currentMapData = React.useMemo(() => ({
    ...mapData,
    selectedMarker,
  }), [mapData, selectedMarker]);

  const value = {
    mapData: mapRouteActive && !hasAttemptedRouteLoad
      ? { ...currentMapData, loading: true }
      : currentMapData,
    setMapData, // Expose setter if needed for manual overrides
    toggleLayer: (layer) => setMapData(prev => ({
      ...prev,
      showLayers: { ...prev.showLayers, [layer]: !prev.showLayers[layer] }
    })),
    setFilter: (filter) => setMapData(prev => ({ ...prev, filter })),
    setSelectedMarker: (marker) => setMapData(prev => {
      const next=getMarkerIdentity(marker);
      const record=resolveSelectedMarker(next,prev);
      const previous=prev.selectedMarker;
      const parent=previous?.type==='hospital' && record?.type==='emergency'
        && record.data.hospital_id===previous.id ? previous
        : next?.id===previous?.id && next?.type===previous?.type ? prev.parentMarker : null;
      return {...prev,selectedMarker:next,parentMarker:parent};
    }),
    closeSelectedMarker: () => setMapData(prev=>({
      ...prev,selectedMarker:resolveSelectedMarker(prev.parentMarker,prev)?prev.parentMarker:null,parentMarker:null,
    })),
    refresh: refreshMapData,
    recenterMap: () => {
      window.dispatchEvent(new CustomEvent('recenter-map'));
      toast.info("Recentering map to your location...");
    }
  };

  return (
    <MapContext.Provider value={value}>
      {children}
    </MapContext.Provider>
  );
};
