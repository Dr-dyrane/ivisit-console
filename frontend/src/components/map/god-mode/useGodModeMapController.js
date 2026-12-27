import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useBreakpoint } from '../../../hooks/useBreakpoint';
import { useTheme } from '../../../contexts/ThemeContext';
import { useAuth } from '../../../contexts/AuthContext';
import { useMapContext } from '../../../contexts/MapContext';
import { getConsoleModuleRailItems } from '../../../config/consoleModuleRail';
import { useWayfindingNav } from '../../console/WorkspaceStage';
import { driverManagementService } from '../../../services/driverManagementService';
import { handleApiError } from '../../../utils/errorHandler';
import { PROVIDER_MAP_STYLES as MAP_STYLES } from '../../../constants/appMapStyles';
import {
  MAP_VIEW_RADIUS_KM,
  buildRoutePreview,
  filterMapEntitiesByRadius,
  getMapFocus,
  getMapLensSummary,
  resolveMapEntityLocation,
  matchesAssignedUnit,
  projectRequestUnit,
  toMapPoint,
} from '../mapViewModel';
import { operatorLocationCopy, useOperatorLocation } from '../useOperatorLocation';
import { demoPreviewEnabled } from '../../../lib/supabase';
import { GOOGLE_MAPS_API_KEY } from '../MapRenderers/google-maps/presentation';
import {
  DRIVER_STATUS_COPY,
  getPriorityColor,
  getRoutePrimaryColor,
  getStatusColor,
} from './mapPresentation';
import { useDriverLocationTracking } from './useDriverLocationTracking';
import { useDriverDispatchFeed } from './useDriverDispatchFeed';
import { buildNetworkMapModel, projectNetworkMarkers } from './networkMapModel';

const isDriverProvider = (profile) => profile?.role === 'provider'
  && ['driver', 'paramedic', 'ambulance', 'ambulance_service'].includes(profile?.provider_type);

const getRoleKind = (profile) => {
  if (profile?.role === 'admin') return 'admin';
  if (profile?.role === 'org_admin') return 'org_admin';
  if (profile?.role === 'dispatcher') return 'dispatcher';
  if (profile?.role === 'provider') return isDriverProvider(profile) ? 'driver' : 'provider';
  if (profile?.role === 'sponsor') return 'sponsor';
  return 'viewer';
};

export function useGodModeMapController() {
  const { theme } = useTheme();
  const { profile, user, isIsolatedDemo } = useAuth();
  const demo = Boolean(demoPreviewEnabled || isIsolatedDemo);
  const { isMobile } = useBreakpoint();
  const { mapData, toggleLayer, setFilter, setSelectedMarker, closeSelectedMarker, refresh } = useMapContext();
  const {
    emergencyRequests,
    ambulances,
    hospitals,
    showLayers,
    filter,
    selectedMarker,
    loading,
    error,
  } = mapData;
  const [driverAction, setDriverAction] = useState(null);
  const [notificationPermission, setNotificationPermission] = useState(() => (
    typeof Notification === 'undefined' ? 'unsupported' : Notification.permission
  ));
  const previousAssignmentIdRef = useRef(null);
  const assignmentStateReadyRef = useRef(false);
  const [mapProvider, setMapProvider] = useState(() => GOOGLE_MAPS_API_KEY ? 'google' : 'leaflet');
  const [privateLocationView, setPrivateLocationView] = useState(false);
  const [isSwitchingMap, setIsSwitchingMap] = useState(false);
  const {
    coordinates: userLocation,
    status: locationStatus,
    requestLocation,
  } = useOperatorLocation({ autoRequest: !demo });
  const { routingPath, handleRailNavigate } = useWayfindingNav();

  const isDark = theme === 'dark';
  const roleKind = useMemo(
    () => getRoleKind(profile),
    [profile],
  );
  const moduleRailItems = useMemo(() => getConsoleModuleRailItems(roleKind), [roleKind]);
  const mapStyles = useMemo(() => (isDark ? MAP_STYLES.dark : MAP_STYLES.light), [isDark]);
  const routePrimaryColor = useMemo(() => getRoutePrimaryColor(isDark), [isDark]);

  const processedEmergencies = useMemo(
    () => emergencyRequests.map(resolveMapEntityLocation).filter(Boolean),
    [emergencyRequests],
  );
  const mappedAmbulances = useMemo(
    () => ambulances.map(resolveMapEntityLocation).filter(Boolean),
    [ambulances],
  );
  const mappedHospitals = useMemo(
    () => hospitals.map(resolveMapEntityLocation).filter(Boolean),
    [hospitals],
  );
  const serviceFilteredRequests = useMemo(
    () => (filter === 'all'
      ? processedEmergencies
      : processedEmergencies.filter((request) => request.service_type === filter)),
    [filter, processedEmergencies],
  );

  const isDriverMode = isDriverProvider(profile);
  const driverFeed = useDriverDispatchFeed({
    enabled: isDriverMode,
    responderId: user?.id || null,
  });
  const driverAssignment = driverFeed.currentAssignment || driverFeed.expiredAssignment;
  const assignedAmbulance = useMemo(() => {
    if (!isDriverMode || !user?.id) return null;
    const assignmentAmbulance = driverAssignment?.ambulance_id
      ? ambulances.find((ambulance) => ambulance?.id === driverAssignment.ambulance_id)
      : null;
    if (assignmentAmbulance) return assignmentAmbulance;
    return ambulances.find((ambulance) => (
      [ambulance?.profile_id, ambulance?.driver_id].includes(user.id)
    )) || null;
  }, [ambulances, driverAssignment?.ambulance_id, isDriverMode, user?.id]);
  const driverMapEmergency = useMemo(
    () => resolveMapEntityLocation(driverAssignment) || driverAssignment,
    [driverAssignment],
  );
  const driverTracking = useDriverLocationTracking({
    assignment: driverAssignment,
    ambulance: assignedAmbulance,
    enabled: Boolean(isDriverMode && assignedAmbulance?.id),
  });
  const driverLocationRecorded = Boolean(driverTracking.telemetryState?.last_known);

  const focus = useMemo(() => getMapFocus({
    userLocation: demo || !isDriverMode ? null : userLocation,
    assignedEmergency: driverMapEmergency,
    selectedMarker: selectedMarker ? {...selectedMarker,data:resolveMapEntityLocation(selectedMarker.data)||selectedMarker.data} : null,
    emergencies: isDriverMode ? serviceFilteredRequests : [],
    hospitals: mappedHospitals,
    ambulances: mappedAmbulances,
  }), [
    demo, isDriverMode,
    driverMapEmergency,
    mappedAmbulances,
    mappedHospitals,
    selectedMarker,
    serviceFilteredRequests,
    userLocation,
  ]);
  const focusLocation = focus.coordinates;
  const filteredRequests = useMemo(
    () => filterMapEntitiesByRadius(serviceFilteredRequests, focusLocation),
    [focusLocation, serviceFilteredRequests],
  );
  const processedAmbulances = useMemo(
    () => filterMapEntitiesByRadius(mappedAmbulances, focusLocation),
    [focusLocation, mappedAmbulances],
  );
  const processedHospitals = useMemo(
    () => filterMapEntitiesByRadius(mappedHospitals, focusLocation),
    [focusLocation, mappedHospitals],
  );
  const allMarkers = useMemo(
    () => [...filteredRequests, ...processedAmbulances, ...processedHospitals],
    [filteredRequests, processedAmbulances, processedHospitals],
  );
  const mapLens = useMemo(() => getMapLensSummary({
    center: focusLocation,
    radiusKm: MAP_VIEW_RADIUS_KM,
    emergencies: serviceFilteredRequests,
    hospitals: mappedHospitals,
    ambulances: mappedAmbulances,
    showLayers,
    sourceState: mapData.sourceState,
  }), [focusLocation, mappedAmbulances, mappedHospitals, serviceFilteredRequests, showLayers, mapData.sourceState]);
  const routeEmergency = selectedMarker?.type === 'emergency'
    ? processedEmergencies.find(record=>record.id===selectedMarker.data?.id)||selectedMarker.data
    : driverMapEmergency;
  const activeRoutes = useMemo(() => buildRoutePreview({
    emergency: routeEmergency,
    ambulances: mappedAmbulances,
    hospitals: mappedHospitals,
    color: routePrimaryColor,
  }), [mappedAmbulances, mappedHospitals, routeEmergency, routePrimaryColor]);
  const network = useMemo(() => !isDriverMode ? buildNetworkMapModel({
    hospitals, emergencies: emergencyRequests, sourceState: mapData.sourceState, role: roleKind,
  }) : null, [roleKind, isDriverMode, hospitals, emergencyRequests, mapData.sourceState]);
  const networkMarkers = useMemo(() => {
    if (!network) return null;
    const selectedRequest=selectedMarker?.type==='emergency'?selectedMarker.data:null;
    const selectedUnit=selectedMarker?.type==='ambulance'?selectedMarker.data:null;
    // A deliberately selected authorized record remains visible outside the browse radius.
    const units=selectedRequest ? ambulances.filter(unit=>matchesAssignedUnit(selectedRequest,unit))
      .map(unit=>projectRequestUnit(selectedRequest,resolveMapEntityLocation(unit)||unit)).filter(toMapPoint)
      : selectedUnit?mappedAmbulances:processedAmbulances;
    return projectNetworkMarkers({
      hospitals:selectedMarker?mappedHospitals:processedHospitals,
      requests:selectedRequest?processedEmergencies:filteredRequests,
      ambulances:units, selectedMarker, network,
    });
  }, [network, processedHospitals, filteredRequests, processedAmbulances, selectedMarker, ambulances, mappedAmbulances, mappedHospitals, processedEmergencies]);
  const networkLayers = network ? {hospitals:true, emergencies:selectedMarker?.type==='emergency', ambulances:['emergency','ambulance'].includes(selectedMarker?.type)} : null;
  const hasMapPoints = allMarkers.length > 0;

  const handleDriverAssignmentAction = useCallback(async (action, reason = null) => {
    if (!driverAssignment?.request_id || !driverAssignment?.assignment_id) {
      toast.warning('No active assignment to update');
      return;
    }

    setDriverAction(action);
    const copy = DRIVER_STATUS_COPY[action] || {
      loading: 'Updating request...',
      success: 'Request updated',
      error: 'Could not update request',
    };
    const toastId = `map-driver-${action}`;
    toast.loading(copy.loading, { id: toastId });
    try {
      if (action === 'accept') {
        await driverManagementService.acceptOffer(driverAssignment.request_id);
        driverTracking.start();
      } else if (action === 'decline') {
        await driverManagementService.declineOffer(driverAssignment.request_id, reason);
        driverTracking.stop({ quiet: true });
      } else if (action === 'arrive') {
        await driverManagementService.arriveAtPatient(driverAssignment.request_id);
      } else if (action === 'complete') {
        await driverManagementService.completeAssignment(driverAssignment.request_id);
        driverTracking.stop({ quiet: true });
      } else {
        throw new Error('Unsupported responder action');
      }
      toast.success(copy.success, { id: toastId });
      try {
        await driverFeed.refresh({ silent: true });
        await refresh();
      } catch {
        toast.warning('Responder action confirmed; refresh failed. Refresh before taking another action.');
      }
    } catch (actionError) {
      toast.error(actionError?.message || copy.error, { id: toastId });
    } finally {
      setDriverAction(null);
    }
  }, [driverAssignment?.assignment_id, driverAssignment?.request_id, driverFeed, driverTracking, refresh]);

  const handleEnableAssignmentAlerts = useCallback(async () => {
    if (typeof Notification === 'undefined') {
      toast.info('Page alerts are not available in this browser');
      setNotificationPermission('unsupported');
      return;
    }
    if (Notification.permission === 'granted') {
      setNotificationPermission('granted');
      toast.success('Page alerts are on while this console is open');
      return;
    }
    if (Notification.permission === 'denied') {
      setNotificationPermission('denied');
      toast.info('Allow browser notifications for alerts while this console is open');
      return;
    }

    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);
    if (permission === 'granted') {
      toast.success('Page alerts are on while this console is open');
    } else {
      toast.info('Page alerts remain off');
    }
  }, []);

  useEffect(() => {
    if (!isDriverMode || driverFeed.loading) return;
    const assignmentId = driverAssignment?.assignment_id || null;
    if (!assignmentStateReadyRef.current) {
      assignmentStateReadyRef.current = true;
      previousAssignmentIdRef.current = assignmentId;
      return;
    }

    if (assignmentId && assignmentId !== previousAssignmentIdRef.current) {
      toast.info('New emergency offer', {
        description: 'Review the pickup and accept or decline the call.',
      });
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        new Notification('New emergency offer', {
          body: `Request #${driverAssignment?.display_id || assignmentId.slice(-6)} needs a response.`,
          tag: `emergency-${assignmentId}`,
        });
      }
    }
    previousAssignmentIdRef.current = assignmentId;
  }, [driverAssignment?.assignment_id, driverAssignment?.display_id, driverFeed.loading, isDriverMode]);

  const switchToBackupMap = useCallback(() => {
    setMapProvider('leaflet');
    setIsSwitchingMap(false);
  }, []);

  useEffect(() => {
    const handleAuthFailure = () => {
      if (mapProvider === 'google' && !isSwitchingMap) {
        console.info('[GodModeMap] Switching to backup map provider');
        switchToBackupMap();
      }
    };
    window.addEventListener('google-maps-auth-failure', handleAuthFailure);
    return () => window.removeEventListener('google-maps-auth-failure', handleAuthFailure);
  }, [isSwitchingMap, mapProvider, switchToBackupMap]);

  const handleRouteRecenter = useCallback(async () => {
    if (demo && privateLocationView) {
      setPrivateLocationView(false);
      return;
    }
    let center = userLocation;
    if (!center && locationStatus !== 'locating') {
      const toastId = 'map-location-request';
      // Demo has an inline locating state and a distinct private-location view.
      // A global progress/success toast can cover the return control.
      if (!demo) toast.loading('Requesting location...', { id: toastId });
      const result = await requestLocation();
      center = result?.coordinates;
      if (center && !demo) toast.success('Location found', { id: toastId });
      else if (!center) toast.info(operatorLocationCopy[result?.status || 'unavailable'], { id: toastId });
    }
    if (!demo && !center && locationStatus === 'locating') toast.info('Location is still loading');
    if (demo) {
      if (center) {
        setSelectedMarker(null);
        setPrivateLocationView(true);
      }
      return;
    }
    const nextCenter = center || focusLocation;
    window.dispatchEvent(new CustomEvent('recenter-map', { detail: { center: nextCenter } }));
  }, [demo, focusLocation, locationStatus, privateLocationView, requestLocation, setSelectedMarker, userLocation]);

  useEffect(() => {
    window.addEventListener('mapRecenterRequested', handleRouteRecenter);
    return () => window.removeEventListener('mapRecenterRequested', handleRouteRecenter);
  }, [handleRouteRecenter]);

  useEffect(() => {
    if (error) handleApiError(error, 'fetch');
  }, [error]);

  return {
    activeRoutes,
    closeSelectedMarker,
    allMarkers: networkMarkers ? [...networkMarkers.hospitals,...networkMarkers.requests,...networkMarkers.ambulances] : allMarkers,
    network, networkUnits: ambulances,
    assignedAmbulance,
    driverAction,
    driverAssignment,
    driverFeedError: driverFeed.error,
    driverFeedLoading: driverFeed.loading,
    driverHospitals: hospitals,
    driverLocationRecorded,
    driverTracking,
    error,
    filteredRequests: networkMarkers?.requests || filteredRequests,
    focus,
    focusLocation,
    getPriorityColor,
    getStatusColor,
    handleDriverAssignmentAction,
    handleEnableAssignmentAlerts,
    handleRailNavigate,
    handleRouteRecenter,
    hasMapPoints,
    isDriverMode,
    isMobile,
    isSwitchingMap,
    loading,
    locationStatus,
    mapData: network ? {...mapData, showLayers:networkLayers} : mapData,
    mapLens,
    mapProvider: privateLocationView ? 'private' : mapProvider,
    demo,
    privateLocationView,
    privateLocation: demo && privateLocationView ? userLocation : null,
    mapStyles,
    moduleRailItems,
    notificationPermission,
    processedAmbulances: networkMarkers?.ambulances || processedAmbulances,
    processedHospitals: networkMarkers?.hospitals || processedHospitals,
    refresh,
    routePrimaryColor,
    routingPath,
    selectedMarker,
    setFilter,
    setIsSwitchingMap,
    setMapProvider,
    setSelectedMarker,
    showLayers: networkLayers || showLayers,
    switchToBackupMap,
    theme,
    toggleLayer,
    userLocation: demo ? null : userLocation,
  };
}
