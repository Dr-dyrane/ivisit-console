import { ProgressiveAddress } from '../../address/ProgressiveAddress';
import { addressReady, formatAddress, scopedQuery, resultCountry } from '../../address/addressModel';
import React, { useEffect, useRef, useState } from 'react';
import { APIProvider, Map, Marker, useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { GoogleMapProviderGuard } from '../../map/MapRenderers/google-maps/GoogleMapProviderGuard';
import { Input } from '../../ui/input';
import { Button } from '../../ui/button';
import { getRequestCoordinates, requestFieldClassName } from './requestModel';

const mapsKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
const availableMaps = Boolean(mapsKey && mapsKey !== 'YOUR_GOOGLE_API_KEY');

export function PickupMap({ coordinates, onPick }) {
  const map = useMap();
  useEffect(() => {
    map?.panTo(coordinates);
  }, [map, coordinates.lat, coordinates.lng]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Marker position={coordinates} draggable onDragEnd={(event) => {
      if (event.latLng) onPick(event.latLng.lat(), event.latLng.lng());
    }} />
  );
}

// Places is opt-in: never send the existing patient address merely by opening a
// request. Search address text only; no patient names, clinical details or IDs.
export function PickupSearch({ onPick, coordinates, revision, geography }) {
  const places = useMapsLibrary('places');
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const [message, setMessage] = useState('');
  const [active, setActive] = useState(false);
  const session = useRef(null);
  const generation = useRef(0);
  useEffect(() => {
    generation.current += 1;
    setSuggestions([]);
    setQuery('');
    setActive(false);
    setMessage('');
    session.current = null;
  }, [revision]);
  useEffect(() => () => { generation.current += 1; }, []);
  useEffect(() => {
    if (!active || query.trim().length < 3 || !places) return undefined;
    if (!places.AutocompleteSuggestion || !places.AutocompleteSessionToken) {
      setMessage('Address lookup is not available. Enter the pickup address or use current location.');
      return undefined;
    }
    const request = ++generation.current;
    const timer = setTimeout(async () => {
      try {
        setMessage('Searching addresses…');
        session.current ||= new places.AutocompleteSessionToken();
        const result = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: scopedQuery(query, geography),
          ...(geography?.country ? { includedRegionCodes: [geography.country.toLowerCase()] } : {}),
          sessionToken: session.current,
        });
        if (generation.current !== request) return;
        const predictions = result.suggestions.map((item) => item.placePrediction).filter(Boolean);
        setSuggestions(predictions);
        setMessage(predictions.length ? '' : 'No matching address. Try another address or enter it manually.');
      } catch {
        if (generation.current !== request) return;
        setSuggestions([]);
        setMessage('Address lookup failed. Enter the pickup address or use current location.');
      }
    }, 400);
    return () => { clearTimeout(timer); };
  }, [active, places, query, geography]);

  const choose = async (prediction) => {
    const request = ++generation.current;
    setActive(false);
    setSuggestions([]);
    setMessage('Resolving selected address…');
    try {
      const place = prediction.toPlace();
      await place.fetchFields({ fields: ['formattedAddress', 'location', 'addressComponents'] });
      if (generation.current !== request) return;
      if (geography?.country && resultCountry(place) !== geography.country) throw new Error('Country mismatch');
      if (!place.location || !place.formattedAddress) throw new Error('Incomplete place');
      session.current = null;
      onPick(place.formattedAddress, place.location.lat(), place.location.lng());
      setMessage('');
      setQuery('');
    } catch {
      if (generation.current !== request) return;
      session.current = null;
      setMessage('Could not resolve that address. Try another address or use current location.');
    }
  };

  const pin = (lat, lng) => onPick(`Map pin selected`, lat, lng);

  return (
    <div className="space-y-2">
      <p className="text-xs text-muted-foreground">Search sends your query and selected area to Google Maps. Omit names and clinical details.</p>
      <Input autoFocus aria-label="Search pickup address" placeholder="Search street or place" value={query}
        className={requestFieldClassName}
        onChange={(event) => {
          generation.current += 1;
          setSuggestions([]);
          setMessage('');
          setActive(true);
          setQuery(event.target.value);
        }}
        onKeyDown={(event) => { if (event.key === 'Enter') event.preventDefault(); }}
      />
      {!places && <p className="text-xs text-muted-foreground">Loading address search. You can enter a pickup address.</p>}
      {message && <p role="status" className="text-xs text-muted-foreground">{message}</p>}
      {suggestions.length > 0 && (
        <div aria-label="Address suggestions" className="max-h-48 space-y-1 overflow-y-auto rounded-inner bg-popover p-1 text-popover-foreground">
          {suggestions.map((prediction) => (
            <button key={prediction.placeId} type="button" onClick={() => choose(prediction)}
              className="block min-h-10 w-full rounded-icon px-3 py-2 text-left text-sm hover:bg-muted focus-visible:bg-muted focus-visible:outline-none">
              {prediction.text.toString()}
            </button>
          ))}
          <p translate="no" className="whitespace-nowrap px-3 text-xs text-muted-foreground">Google Maps</p>
        </div>
      )}
      {coordinates && (
        <>
          <p className="text-xs text-muted-foreground">Confirm on the map. Tap a different point or drag the pin to correct it.</p>
          <div className="h-44 overflow-hidden rounded-inner">
            <Map defaultCenter={coordinates} defaultZoom={15} gestureHandling="cooperative"
              onClick={(event) => { if (event.detail.latLng) pin(event.detail.latLng.lat, event.detail.latLng.lng); }}>
              <PickupMap coordinates={coordinates} onPick={pin} />
            </Map>
          </div>
        </>
      )}
    </div>
  );
}

export function RequestLocationField({ controller }) {
  const { formData, manualPickup, setManualPickup, isCreate, isEdit, isView, setFormData, setPickupNeedsConfirmation } = controller;
  const [searchOpen, setSearchOpen] = useState(false);
  const [locationStatus, setLocationStatus] = useState('');
  const mapUnavailable=React.useCallback(()=>{setSearchOpen(false);setLocationStatus('Map could not load. Enter a pickup address or use current location.');},[]);
  const [locating, setLocating] = useState(false);
  const [revision, setRevision] = useState(0);
  const generation = useRef(0);
  useEffect(() => () => { generation.current += 1; }, []);
  const pair = getRequestCoordinates(formData);
  const coordinates = pair.isValid && pair.hasLatitude ? { lat: pair.latitude, lng: pair.longitude } : null;

  // A newer manual edit or cancellation supersedes both GPS callbacks.
  // Leave the applied pickup and its confirmation state alone.
  const updateManualPickup = (draft) => {
    generation.current += 1;
    setLocating(false);
    setLocationStatus('');
    setSearchOpen(false);
    setManualPickup(draft);
  };

  // Manual input and unlocated creation never inherit an earlier GPS or pin.
  const useTextPickup = (location) => {
    if (!isCreate) return;
    generation.current += 1;
    setLocating(false);
    setSearchOpen(false);
    setManualPickup(null);
    setFormData(previous => ({ ...previous, location, latitude: null, longitude: null }));
    setPickupNeedsConfirmation(false);
    setLocationStatus(location ? 'Address only. No pickup coordinates selected.' : 'Pickup cleared.');
  };

  const applyPickup = (address, lat, lng) => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) return;
    generation.current += 1;
    setLocating(false);
    setLocationStatus('');
    setManualPickup(null);
    setFormData((previous) => ({ ...previous, location: address, latitude: lat, longitude: lng }));
    setPickupNeedsConfirmation(false);
  };

  const useCurrentLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus('Location is unavailable on this device. Enter the address manually.');
      return;
    }
    const request = ++generation.current;
    setLocating(true);
    setLocationStatus('');
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      if (generation.current !== request) return;
      applyPickup(`Current device location`, coords.latitude, coords.longitude);
      setRevision((current) => current + 1);
      // Opening the map is a separate operator choice; do not send current
      // device coordinates to Google just because location permission was granted.
      setPickupNeedsConfirmation(true);
      setLocationStatus('Device location selected. Confirm that this is the patient pickup point.');
    }, () => {
      if (generation.current !== request) return;
      setLocating(false);
      setLocationStatus('Location permission was denied or unavailable. Enter the pickup point manually.');
    }, { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 });
  };

  return (
    <div className="space-y-2">
      {formData.location && <p className="break-words text-sm">Pickup · {formData.location}</p>}
      {isEdit && <p className="text-sm text-muted-foreground">This request cannot save a replacement pickup.</p>}
      {isCreate && !isView && !isEdit && (
        <>
          {manualPickup ? <>
            <ProgressiveAddress prefix="pickup" focus value={manualPickup} onChange={updateManualPickup}/>
            <div className="flex flex-wrap gap-2">
              <Button type="button" disabled={!addressReady(manualPickup)}
                onClick={()=>useTextPickup(formatAddress(manualPickup))}>Use address only</Button>
              <Button type="button" variant="ghost" onClick={() => updateManualPickup(null)}>Cancel</Button>
            </div>
          </> : <Button type="button" variant="outline" onClick={() => updateManualPickup({})}>
            Enter pickup address
          </Button>}
          <div className="flex flex-wrap gap-2">
            {!manualPickup && (formData.location || pair.hasLatitude || pair.hasLongitude || locating) &&
              <Button type="button" variant="ghost" size="sm" onClick={()=>useTextPickup('')}>Clear pickup</Button>}
            {availableMaps && <Button type="button" variant="outline" size="sm" onClick={() => { generation.current += 1; setLocating(false); setLocationStatus(''); setSearchOpen((open) => !open); }} aria-expanded={searchOpen}>
              {searchOpen ? 'Hide map search' : 'Find address / map'}
            </Button>}
            <Button type="button" variant="outline" size="sm" onClick={() => {setSearchOpen(false); useCurrentLocation();}} disabled={locating}>{locating ? 'Finding location…' : 'Use current location'}</Button>
          </div>
          {!availableMaps && <p className="text-xs text-muted-foreground">Address search is not configured. Enter a pickup address or use current location.</p>}
          {locationStatus && <p role="status" className="text-xs text-muted-foreground">{locationStatus}</p>}
          {availableMaps && searchOpen && (
            <APIProvider apiKey={mapsKey} onError={mapUnavailable}>
              <GoogleMapProviderGuard onUnavailable={mapUnavailable}>
              <PickupSearch geography={manualPickup} onPick={applyPickup} coordinates={coordinates} revision={`${revision}:${formData.latitude}:${formData.longitude}`} />
              </GoogleMapProviderGuard>
            </APIProvider>
          )}
        </>
      )}
    </div>
  );
}
