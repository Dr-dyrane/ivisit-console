import React, {useLayoutEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {APIProvider,useMapsLibrary} from '@vis.gl/react-google-maps';
import {LocateFixed, MapPin, Pencil, RotateCcw} from 'lucide-react';
import {AppMapSheet} from './AppMapSheet';
import {operatorLocationCopy} from './useOperatorLocation';
import {requestDriverMapPin} from './MapRefiner/driverMapPin';
import {ProgressiveAddress} from '../address/ProgressiveAddress';
import {addressReady} from '../address/addressModel';
import {GOOGLE_MAPS_API_KEY} from './MapRenderers/google-maps/presentation';
import {useGoogleMapProviderUnavailable} from './MapRenderers/google-maps/GoogleMapProviderGuard';
import {MapLocationSearch,resolveManualMapAddress,sameMapPin} from './MapLocationSearch';
import {MapLocationAction} from './MapLocationAction';
import {SpatialDestinationGlyph} from '../console/SpatialDestinationGlyph';
import './MapLocationSetup.css';

const optionClass='flex min-h-11 w-full items-center gap-3 rounded-inner px-3 text-left text-sm font-semibold transition-colors hover:bg-foreground/[0.08] focus-visible:outline focus-visible:outline-2 disabled:opacity-50';
function LocationSetup({host, initialCanvas, demo, currentPin, onClose, places, geocoder,operatorStatus,requestOperatorLocation,providerUnavailable=false}) {
  const [phase,setPhase]=useState('choose');
  const [address,setAddress]=useState({});
  const [candidate,setCandidate]=useState(null);
  const [manualResults,setManualResults]=useState([]);
  const [message,setMessage]=useState('');
  const [busy,setBusy]=useState(false);
  const status=operatorStatus;
  const heading=useRef(null),active=useRef(false),requestId=useRef(0),returnPhase=useRef('choose');
  const [canvas,setCanvas]=useState(initialCanvas);
  const pinActive=useRef(Boolean(initialCanvas));
  useLayoutEffect(()=>{
    active.current=true;
    host.dataset.mapLocationSetup='open';
    const escape=event=>{if(event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();event.stopPropagation();onClose();}};
    host.addEventListener('keydown',escape);
    return ()=>{
      active.current=false;requestId.current+=1;
      host.removeEventListener('keydown',escape);
      delete host.dataset.mapLocationSetup;
      requestDriverMapPin(host,'cancel');
    };
  },[host,onClose]);
  useLayoutEffect(()=>{heading.current?.focus({preventScroll:true});},[phase]);
  const beginPin=(resolved=null)=>{
    requestId.current+=1;setBusy(false);
    const surface=(canvas?.isConnected&&pinActive.current)?canvas:requestDriverMapPin(host,'begin')?.element;
    if(!surface?.isConnected||getComputedStyle(surface).visibility==='hidden'||surface.closest('[data-google-basemap=loading]')){
      requestDriverMapPin(host,'cancel');pinActive.current=false;setCanvas(null);
      setMessage('The map is still loading. Try again shortly.');return false;
    }
    pinActive.current=true;
    if(resolved&&!requestDriverMapPin(host,'preview',resolved.point)){
      requestDriverMapPin(host,'cancel');pinActive.current=false;setCanvas(null);
      setMessage('Could not show this place on the map. Try again.');return false;
    }
    returnPhase.current=phase;setCandidate(resolved);setCanvas(surface);setMessage('');setPhase('pin');return true;
  };
  const confirmPin=()=>{
    // A verified provider address belongs only to its resolved point. After a
    // user moves the map, explicitly switch to a pin-only location before saving.
    if(candidate){
      const preview=requestDriverMapPin(host,'inspect');
      if(!preview){setMessage('The map changed. Cancel and try again.');return;}
      if(!sameMapPin(preview,candidate.point)){
        setCandidate(null);setMessage('The pin moved. Use this point without the searched address?');return;
      }
    }
    const point=requestDriverMapPin(host,'confirm');
    if(!point){setMessage('The map changed. Cancel and try again.');return;}
    const verified=candidate&&sameMapPin(point,candidate.point);
    onClose({label:verified?'Map location confirmed privately':'Pinned manually · not shared as GPS',point,...(verified?{address:candidate.address}:{})});
  };
  const useMyLocation=async()=>{
    if(demo||!requestOperatorLocation)return;
    const id=++requestId.current;
    setMessage('');
    const result=await requestOperatorLocation();
    if(!active.current||requestId.current!==id)return;
    const point=result?.coordinates;
    if(!point){setMessage(operatorLocationCopy[result?.status || 'unavailable']);return;}
    if(!pinActive.current)pinActive.current=Boolean(requestDriverMapPin(host,'begin'));
    if(!requestDriverMapPin(host,'center',point)){setMessage('The map is not ready to center yet.');return;}
    onClose({label:'Map centered privately'});
  };
  const searchManual=async()=>{
    if(busy||!addressReady(address)||(!demo&&(!geocoder||providerUnavailable)))return;
    const id=++requestId.current;setBusy(true);setManualResults([]);setMessage('');
    try{
      const options=await resolveManualMapAddress(address,{demo,geocoder});
      if(!active.current||requestId.current!==id)return;
      setBusy(false);
      if(options.length===1)beginPin(options[0]);
      else {setManualResults(options);if(!options.length)setMessage('No matching address. You can choose a pin instead.');}
    }catch{if(active.current&&requestId.current===id){setBusy(false);setMessage('Could not find that address. You can choose a pin instead.');}}
  };
  const updateAddress=next=>{requestId.current++;setAddress(next);setManualResults([]);setMessage('');setBusy(false);};
  const back=()=>{
    requestId.current+=1;setBusy(false);setMessage('');
    if(phase==='address'){setPhase('choose');return;}
    if(phase!=='pin'){onClose();return;}
    requestDriverMapPin(host,'cancel');
    pinActive.current=false;setCanvas(null);setCandidate(null);setPhase(returnPhase.current);
  };
  return <>
    {phase==='pin'&&canvas?.isConnected&&createPortal(
      <span className="map-location-reticle" data-location-pin-center aria-hidden="true"><SpatialDestinationGlyph path="/map" size={50} legacy/></span>,canvas)}
    <AppMapSheet key={phase==='pin'?'pin':'options'} fixedDetents={phase!=='pin'} initial="half" title="Set location" backLabel={phase==='pin'?'Back to location options':phase==='address'?'Back to location search':'Back to map'} onBack={back}
      className={phase==='pin'?'map-location-setup map-location-pin':'map-location-setup'} collapsedContent={({setDetent})=><button className={optionClass} type="button" onClick={()=>setDetent('half')}><MapPin aria-hidden="true" size={18}/>{phase==='pin'?'Confirm location':'Set location'}</button>}>
      <div className="space-y-2 pb-2" data-map-location-panel>
        <header className="map-sheet-heading pb-1">
          <h2 ref={heading} tabIndex={-1} className="text-base font-semibold leading-tight [overflow-wrap:anywhere]">{phase==='pin'?(candidate?'Confirm location':'Position the pin'):phase==='address'?'Enter address':'Set location'}</h2>
        </header>
        {phase==='choose'?<>
          <MapLocationSearch demo={demo} places={places} providerUnavailable={providerUnavailable} onPick={beginPin}/>
          {!demo&&<MapLocationAction icon={LocateFixed} tone="active" chevron={false} onClick={useMyLocation} disabled={!requestOperatorLocation||status==='locating'}
            label={status==='locating'?'Finding your location…':'Use my location'}/>}
          <MapLocationAction icon={MapPin} tone="primary" onClick={()=>beginPin()} disabled={status==='locating'} label="Choose on map"/>
          <MapLocationAction icon={Pencil} onClick={()=>{requestId.current++;setMessage('');setPhase('address');}} label="Enter manually"/>
          {currentPin&&<MapLocationAction icon={RotateCcw} chevron={false} onClick={()=>onClose({clear:true})} label="Clear manual location"/>}
        </>:phase==='address'?<>
          <ProgressiveAddress prefix="map-manual-address" value={address} onChange={updateAddress}/>
          <button type="button" disabled={busy||!addressReady(address)||(!demo&&(!geocoder||providerUnavailable))} className={optionClass+' map-spatial-cta justify-center'} onClick={searchManual}>{busy?'Finding address…':'Find address'}</button>
          {manualResults.map(row=><MapLocationAction key={row.address} icon={MapPin} tone="primary" label={row.address} onClick={()=>beginPin(row)}/>)}
          <MapLocationAction icon={MapPin} tone="primary" onClick={()=>beginPin()} label="Choose pin without address"/>
        </>:<div className="space-y-2">
          {candidate&&<p className="px-1 text-sm font-medium">{candidate.address}</p>}
          <p className="px-1 text-xs text-muted-foreground">Move the map to position the pin.</p>
          <div className="map-location-keyboard-pan" role="group" tabIndex={0} aria-label="Adjust pin using arrow keys" onKeyDown={event=>{
            const direction={ArrowUp:'north',ArrowLeft:'west',ArrowDown:'south',ArrowRight:'east'}[event.key];
            if(direction){event.preventDefault();event.stopPropagation();requestDriverMapPin(host,`pan-${direction}`);}
          }}>Arrow keys move the map</div>
          <button type="button" className={`${optionClass} map-spatial-cta justify-center`} onClick={confirmPin}>Use location</button>
        </div>}
        {message&&<p className="px-1 text-xs text-muted-foreground" role="status">{message}</p>}
      </div>
    </AppMapSheet>
  </>;
}
function GoogleLocationSetup(props){
  const places=useMapsLibrary('places'),library=useMapsLibrary('geocoding');
  const unavailable=useGoogleMapProviderUnavailable();
  const geocoder=React.useMemo(()=>library?new library.Geocoder():null,[library]);
  return <LocationSetup {...props} places={places} geocoder={geocoder} providerUnavailable={unavailable||props.providerUnavailable}/>;
}
export function MapLocationSetup(props){
  const [failed,setFailed]=useState(false);
  if(props.demo)return <LocationSetup {...props}/>;
  if(!GOOGLE_MAPS_API_KEY||GOOGLE_MAPS_API_KEY==='YOUR_GOOGLE_API_KEY')return <LocationSetup {...props} providerUnavailable/>;
  return <APIProvider apiKey={GOOGLE_MAPS_API_KEY} onError={()=>setFailed(true)}><GoogleLocationSetup {...props} providerUnavailable={failed}/></APIProvider>;
}
