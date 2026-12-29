import { scopedQuery } from '../address/addressModel';
import React, { useEffect, useRef, useState } from 'react';
import { APIProvider, useMapsLibrary } from '@vis.gl/react-google-maps';
import { demoPreviewEnabled } from '../../lib/supabase';
import { organizationAddressFromPlace } from './organizationAddress';

const mapsKey = process.env.REACT_APP_GOOGLE_MAPS_API_KEY;
export const canSearchOrganizationAddress = Boolean(!demoPreviewEnabled && mapsKey && mapsKey !== 'YOUR_GOOGLE_API_KEY');

export function OrganizationAddressPredictions({ country, geography, onSelect, onManual, places }) {
  const [query, setQuery] = useState('');
  const [options, setOptions] = useState([]);
  const [message, setMessage] = useState('');
  const generation = useRef(0);
  const token = useRef(null);
  const input = useRef(null);
  const choices = useRef([]);
  useEffect(() => () => { generation.current += 1; }, []);
  useEffect(() => {
    if (!places?.AutocompleteSuggestion || !places?.AutocompleteSessionToken || query.trim().length < 3) return undefined;
    const version = ++generation.current;
    const timer = setTimeout(async () => {
      setMessage('Finding addresses…');
      try {
        token.current ||= new places.AutocompleteSessionToken();
        const response = await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({
          input: scopedQuery(query, geography), includedRegionCodes: [country.toLowerCase()], sessionToken: token.current,
        });
        if (generation.current !== version) return;
        const matches = (response.suggestions || []).map(item => item.placePrediction).filter(Boolean).slice(0, 5);
        setOptions(matches);
        setMessage(matches.length ? '' : 'No matches. Try another address or enter it manually.');
      } catch {
        if (generation.current === version) setMessage('Suggestions are unavailable. You can enter the address manually.');
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [query, country, places, geography]);

  const choose = async prediction => {
    const version = ++generation.current;
    setOptions([]);
    setMessage('Checking address…');
    try {
      const place = prediction.toPlace();
      await place.fetchFields({ fields: ['formattedAddress', 'addressComponents'] });
      if (generation.current !== version) return;
      const address = organizationAddressFromPlace(place, country);
      const conflicts = key => geography?.[key] && address?.[key] &&
        geography[key].trim().toLowerCase() !== address[key].trim().toLowerCase();
      if (!address || conflicts('state') || conflicts('city')) throw new Error('Address mismatch');
      token.current = null;
      onSelect(address);
    } catch {
      if (generation.current !== version) return;
      token.current = null;
      setMessage('Could not confirm that address in the selected area. Try again or enter it manually.');
    }
  };

  return <div className="space-y-2">
    <label htmlFor="organization-address-lookup" className="block text-sm font-medium">Find street address</label>
    <p className="text-xs text-muted-foreground">Search sends the address you type to Google Maps.</p>
    <input ref={input} id="organization-address-lookup" autoFocus value={query} maxLength={240} autoComplete="off"
      placeholder="Start typing a street address" className="h-12 w-full rounded-inner bg-foreground/[0.06] px-4"
      onChange={event => { generation.current += 1; setOptions([]); setMessage(''); setQuery(event.target.value); }}
      onKeyDown={event => {
        if (event.key === 'ArrowDown' && options.length) { event.preventDefault(); choices.current[0]?.focus(); }
        if (event.key === 'Enter') event.preventDefault();
        if (event.key === 'Escape') { event.preventDefault(); onManual(); }
      }} />
    {Boolean(options.length) && <div className="overflow-hidden rounded-inner bg-foreground/[0.045]">
      <ul aria-label="Suggested addresses" className="space-y-0.5">
      {options.map((option, index) => <li key={option.placeId || index}>
        <button ref={element => { choices.current[index] = element; }} type="button"
          className="min-h-11 w-full px-4 py-2 text-left text-sm hover:bg-foreground/[0.07] focus-visible:bg-foreground/[0.07]"
          onClick={() => choose(option)}
          onKeyDown={event => {
            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              const next = event.key === 'ArrowDown' ? index + 1 : index - 1;
              (choices.current[next] || input.current)?.focus();
            }
            if (event.key === 'Escape') { event.preventDefault(); input.current?.focus(); }
          }}>{option.text?.toString()}</button>
      </li>)}
    </ul><p translate="no" className="px-4 pb-2 pt-1 text-right text-xs text-muted-foreground">Google Maps</p></div>}
    <p role="status" className="text-xs text-muted-foreground">{message || (!places ? 'Loading address lookup…' : '')}</p>
    <div className="flex flex-wrap items-center justify-between gap-2">
      <button type="button" className="min-h-11 text-sm font-medium underline underline-offset-4" onClick={onManual}>Enter manually</button>
    </div>
  </div>;
}

function PlacesLookup(props) {
  const places = useMapsLibrary('places');
  return <OrganizationAddressPredictions {...props} places={places} />;
}

export function OrganizationAddressSearch(props) {
  const [failed, setFailed] = useState(false);
  if (failed) return <div className="space-y-2 text-sm"><p role="status">Address suggestions are unavailable.</p><button type="button" className="min-h-11 underline" onClick={props.onManual}>Enter manually</button></div>;
  return <APIProvider apiKey={mapsKey} onError={() => setFailed(true)}><PlacesLookup {...props} /></APIProvider>;
}
