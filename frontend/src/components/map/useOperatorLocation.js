import { useCallback, useEffect, useRef, useState } from 'react';

const LOCATION_OPTIONS = {
  enableHighAccuracy: true,
  timeout: 10000,
  maximumAge: 300000,
};

const unavailableState = (error) => ({
  status: Number(error?.code) === 1 ? 'denied' : Number(error?.code) === 3 ? 'timeout' : 'unavailable',
  coordinates: null,
  error: error || new Error('Location is unavailable.'),
});

export const operatorLocationCopy = {
  idle: 'Location off',
  locating: 'Finding your location',
  denied: 'Location denied · allow browser access',
  timeout: 'Location timed out · retry',
  unavailable: 'Location unavailable · retry',
  available: 'Location ready',
};

export const useOperatorLocation = ({ autoRequest = true } = {}) => {
  const requestRef = useRef(0);
  const mountedRef = useRef(false);
  const [location, setLocation] = useState({
    scope: autoRequest,
    status: autoRequest ? 'locating' : 'idle',
    coordinates: null,
    error: null,
  });

  const requestLocation = useCallback(() => {
    const requestId = ++requestRef.current;
    setLocation({ scope: autoRequest, status: 'locating', coordinates: null, error: null });

    return new Promise((resolve) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        const next = unavailableState(new Error('This device does not provide browser location.'));
        if (mountedRef.current && requestRef.current === requestId) setLocation({ ...next, scope: autoRequest });
        resolve(next);
        return;
      }

      try {
        navigator.geolocation.getCurrentPosition(
        (position) => {
          const coordinates = {
            lat: Number(position.coords.latitude),
            lng: Number(position.coords.longitude),
          };
          if (!mountedRef.current || requestRef.current !== requestId) return resolve(null);
          if (!Number.isFinite(coordinates.lat) || !Number.isFinite(coordinates.lng)
            || Math.abs(coordinates.lat) > 90 || Math.abs(coordinates.lng) > 180) {
            const next = unavailableState(new Error('Invalid device location'));
            setLocation({ ...next, scope: autoRequest });
            return resolve(next);
          }
          const next = { status: 'available', coordinates, error: null };
          setLocation({ ...next, scope: autoRequest });
          resolve(next);
        },
        (error) => {
          if (!mountedRef.current || requestRef.current !== requestId) return resolve(null);
          const next = unavailableState(error);
          setLocation({ ...next, scope: autoRequest });
          resolve(next);
        },
        LOCATION_OPTIONS,
      );
      } catch (error) {
        if (!mountedRef.current || requestRef.current !== requestId) return resolve(null);
        const next = unavailableState(error);
        setLocation({ ...next, scope: autoRequest });
        resolve(next);
      }
    });
  }, [autoRequest]);

  useEffect(() => {
    mountedRef.current = true;
    if (autoRequest) requestLocation();
    else setLocation(current=>current.scope===autoRequest?current:{scope:autoRequest,status:'idle',coordinates:null,error:null});
    return () => {
      mountedRef.current = false;
      requestRef.current += 1;
    };
  }, [autoRequest, requestLocation]);

  // On live/Demo transition do not expose a previous scope's location even for
  // the one render before the request effect restarts.
  const visible=location.scope===autoRequest?location:{status:autoRequest?'locating':'idle',coordinates:null,error:null};
  return { ...visible, requestLocation };
};
