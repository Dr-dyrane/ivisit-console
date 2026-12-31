import React,{useEffect,useRef,useState} from 'react';
import {MapPin,Search} from 'lucide-react';
import {formatAddress,resultCountry} from '../address/addressModel';
import {MapLocationAction} from './MapLocationAction';

// Local fixture addresses only, never calls Google from Demo.
export const DEMO_MAP_LOCATIONS=[
  {address:'Sample Avenue, Lagos, Nigeria',point:{lat:6.5244,lng:3.3792}},
  {address:'Sample Avenue, Main Entrance, Lagos, Nigeria',point:{lat:6.5251,lng:3.3801}},
  {address:'Demo Medical Road, Lagos, Nigeria',point:{lat:6.5235,lng:3.3781}},
];
export function confirmedMapLocation(address,location){
  const lat=typeof location?.lat==='function'?location.lat():location?.lat;
  const lng=typeof location?.lng==='function'?location.lng():location?.lng;
  if(typeof address!=='string'||!address.trim()||!Number.isFinite(lat)||!Number.isFinite(lng)||Math.abs(lat)>90||Math.abs(lng)>180)return null;
  return {address:address.trim(),point:{lat,lng}};
}
export function matchingDemoLocations(query){
  const tokens=query.toLowerCase().trim().split(/[,\s]+/).filter(Boolean);
  return tokens.length?DEMO_MAP_LOCATIONS.filter(p=>tokens.every(token=>p.address.toLowerCase().includes(token))):[];
}
// Facility editor's explicit, country-scoped forward geocode, without any record write.
export async function resolveManualMapAddress(draft,{demo,geocoder}){
  if(demo)return draft.country==='NG'?matchingDemoLocations([draft.address,draft.city,draft.state].join(' ')):[];
  if(!geocoder)return [];
  const response=await geocoder.geocode({address:formatAddress(draft),componentRestrictions:{country:draft.country}});
  return (response.results||[]).filter(row=>resultCountry(row)===draft.country)
    .map(row=>confirmedMapLocation(row.formatted_address,row.geometry?.location)).filter(Boolean).slice(0,6);
}
export const sameMapPin=(a,b)=>Boolean(a&&b&&Math.abs(a.lat-b.lat)<0.00001&&Math.abs((((a.lng-b.lng)+540)%360)-180)<0.00001);

// Same opt-in Places session/debounce pattern as RequestLocationField. Only typed
// text is transmitted; neither the current pin nor any patient data is sent.
export function MapLocationSearch({demo,places,onPick,providerUnavailable=false}){
  const [query,setQuery]=useState(''),[results,setResults]=useState([]),[message,setMessage]=useState('');
  const session=useRef(null),generation=useRef(0),input=useRef(null),choices=useRef([]);
  useEffect(()=>()=>{generation.current+=1;},[]);
  useEffect(()=>{
    if(query.trim().length<3)return;
    if(!demo&&(!places?.AutocompleteSuggestion||!places?.AutocompleteSessionToken||providerUnavailable))return;
    const version=++generation.current;
    const timer=setTimeout(async()=>{
      setMessage('Finding places…');
      try{
        let found;
        if(demo)found=matchingDemoLocations(query);
        else {
          session.current ||= new places.AutocompleteSessionToken();
          const response=await places.AutocompleteSuggestion.fetchAutocompleteSuggestions({input:query.trim(),sessionToken:session.current});
          found=(response.suggestions||[]).map(item=>item.placePrediction).filter(Boolean).slice(0,5);
        }
        if(generation.current!==version)return;
        setResults(found);setMessage(found.length?'':'No matches. Try another place or enter manually.');
      }catch{if(generation.current===version){setResults([]);setMessage('Search is unavailable. Enter manually or choose on the map.');}}
    },400);
    return()=>clearTimeout(timer);
  },[query,demo,places,providerUnavailable]);
  const choose=async result=>{
    const version=++generation.current;
    setResults([]);setMessage('Finding location…');
    try{
      let candidate=result;
      if(!demo){const place=result.toPlace();await place.fetchFields({fields:['formattedAddress','location']});candidate=confirmedMapLocation(place.formattedAddress,place.location);}
      if(generation.current!==version)return;
      session.current=null;
      if(!candidate)throw Error('Missing coordinates');
      onPick(candidate);setMessage('');
    }catch{if(generation.current===version){session.current=null;setMessage('Could not confirm that place. Try another or choose on the map.');}}
  };
  return <div className="space-y-2">
    <div className="relative">
      <Search aria-hidden="true" size={17} className="pointer-events-none absolute inset-y-0 left-3 my-auto text-muted-foreground"/>
      <input ref={input} aria-label="Search address or place" placeholder="Search address or place" className="h-12 w-full rounded-inner bg-foreground/[0.06] pl-10 pr-3 text-base focus-visible:ring-2 focus-visible:ring-foreground/50" value={query} maxLength={240} autoComplete="off"
        onChange={e=>{generation.current++;setResults([]);setMessage('');setQuery(e.target.value);}}
        onKeyDown={e=>{if(e.key==='ArrowDown'&&results.length){e.preventDefault();choices.current[0]?.focus();}if(e.key==='Enter')e.preventDefault();}}/>
    </div>
    {providerUnavailable&&!demo&&<p role="status" className="text-xs text-muted-foreground">Search is unavailable. Choose on the map.</p>}
    {!providerUnavailable&&!demo&&query.trim().length>=3&&!places&&<p role="status" className="text-xs text-muted-foreground">Loading search…</p>}
    {!demo&&query.trim().length>=3&&places&&(!places.AutocompleteSuggestion||!places.AutocompleteSessionToken)&&<p role="status" className="text-xs text-muted-foreground">Search is unavailable. Choose on the map.</p>}
    {message&&<p role="status" className="text-xs text-muted-foreground">{message}</p>}
    {Boolean(results.length)&&<ul aria-label="Matching places" className="space-y-1">
      {results.map((p,index)=><li key={p.placeId||p.address}>
        <MapLocationAction ref={el=>{choices.current[index]=el;}} icon={MapPin} tone="primary" label={demo?p.address:p.text?.toString()} onClick={()=>choose(p)}
          onKeyDown={e=>{if(e.key==='ArrowDown'||e.key==='ArrowUp'){e.preventDefault();(choices.current[index+(e.key==='ArrowDown'?1:-1)]||input.current)?.focus();}if(e.key==='Escape'){e.preventDefault();input.current?.focus();}}}/>
        </li>)}
      {!demo&&<li translate="no" className="px-3 text-right text-xs text-muted-foreground">Google Maps</li>}
    </ul>}
  </div>;
}
