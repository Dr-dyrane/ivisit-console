import React, {useLayoutEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Crosshair, LocateFixed, MapPin} from 'lucide-react';
import {AppMapSheet} from './AppMapSheet';
import {operatorLocationCopy, useOperatorLocation} from './useOperatorLocation';
import {requestDriverMapPin} from './MapRefiner/driverMapPin';
import {ProgressiveAddress} from '../address/ProgressiveAddress';
import {addressReady,formatAddress} from '../address/addressModel';
import './MapLocationSetup.css';

const optionClass='flex min-h-11 w-full items-center gap-3 rounded-inner px-3 text-left text-sm font-semibold transition-colors hover:bg-foreground/[0.08] focus-visible:outline focus-visible:outline-2 disabled:opacity-50';
export function MapLocationSetup({host, initialCanvas, demo, fromAddress=false, currentPin, onClose}) {
  const [phase,setPhase]=useState(fromAddress?'address':'choose');
  const [address,setAddress]=useState(currentPin?.address||{});
  const [attachAddress,setAttachAddress]=useState(false);
  const [message,setMessage]=useState('');
  const {requestLocation,status}=useOperatorLocation({autoRequest:false});
  const heading=useRef(null),active=useRef(false),requestId=useRef(0);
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
  const beginPin=(withAddress=false)=>{
    const surface=(canvas?.isConnected&&pinActive.current)?canvas:requestDriverMapPin(host,'begin')?.element;
    if(!surface?.isConnected){setMessage('The map is still loading. Try again shortly.');return false;}
    pinActive.current=true;setAttachAddress(withAddress===true);setCanvas(surface);setMessage('');setPhase('pin');return true;
  };
  const confirmPin=()=>{
    const point=requestDriverMapPin(host,'confirm');
    if(!point){setMessage('The map changed. Cancel and try again.');return;}
    onClose({label:'Pinned manually · not shared as GPS',point,...(attachAddress&&addressReady(address)?{address}:{})});
  };
  const useMyLocation=async()=>{
    if(demo)return;
    const id=++requestId.current;
    setMessage('');
    const result=await requestLocation();
    if(!active.current||requestId.current!==id)return;
    const point=result?.coordinates;
    if(!point){setMessage(operatorLocationCopy[result?.status || 'unavailable']);return;}
    if(!pinActive.current)pinActive.current=Boolean(requestDriverMapPin(host,'begin'));
    if(!requestDriverMapPin(host,'center',point)){setMessage('The map is not ready to center yet.');return;}
    onClose({label:'Map centered privately'});
  };
  const back=()=>{
    if(phase!=='pin'){onClose();return;}
    requestDriverMapPin(host,'cancel');
    pinActive.current=false;setCanvas(null);setMessage('');setPhase(fromAddress?'address':'choose');
  };
  return <>
    {phase==='pin'&&canvas?.isConnected&&createPortal(
      <span className="map-location-reticle pointer-events-none absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-full" aria-hidden="true"><MapPin size={38}/></span>,canvas)}
    <AppMapSheet fixedDetents initial={fromAddress?'expanded':'half'} title="Set location" backLabel={phase==='pin'?(fromAddress?'Back to address':'Back to location options'):'Back to map'} onBack={back}
      className="map-location-setup" collapsedContent={({setDetent})=><button className={optionClass} type="button"
        onClick={()=>{if(phase==='pin'||beginPin(false))setDetent('half');}}><MapPin aria-hidden="true" size={18}/>Choose on map</button>}>
      <div className="space-y-2 pb-2" data-map-location-panel>
        <header className="map-sheet-heading pb-1">
          <h2 ref={heading} tabIndex={-1} className="text-base font-semibold leading-tight [overflow-wrap:anywhere]">{phase==='pin'?'Adjust the pin':phase==='address'?'Set map location':'Set location'}</h2>
        </header>
        {phase==='address'?<>
          {!demo&&<button type="button" className={optionClass} onClick={useMyLocation} disabled={status==='locating'}>
            <LocateFixed aria-hidden="true" size={18}/>{status==='locating'?'Finding your location…':'Use my location'}
          </button>}
          <ProgressiveAddress prefix="map-manual-address" value={address} onChange={setAddress}/>
          <button type="button" disabled={!addressReady(address)} className={optionClass+' map-spatial-cta justify-center'} onClick={()=>beginPin(true)}>Place address on map</button>
          <button type="button" className={optionClass} onClick={beginPin}><MapPin aria-hidden="true" size={18}/>Choose on map without an address</button>
          {currentPin&&<button type="button" className={optionClass} onClick={()=>onClose({clear:true})}>Clear manual location</button>}
        </>:phase==='choose'?<>
          {!demo&&<button type="button" className={optionClass} onClick={useMyLocation} disabled={status==='locating'}>
            <LocateFixed aria-hidden="true" size={18}/>{status==='locating'?'Finding your location…':'Use my location'}
          </button>}
          <button type="button" className={optionClass} onClick={beginPin} disabled={status==='locating'}><MapPin aria-hidden="true" size={18}/>Choose on map</button>
        </>:<div className="space-y-2">
          {attachAddress&&addressReady(address)&&<p className="px-1 text-xs text-muted-foreground">{formatAddress(address)}</p>}
          <button type="button" className={`${optionClass} map-spatial-cta justify-center`} onClick={confirmPin}><Crosshair aria-hidden="true" size={18}/>Confirm pin</button>
          <div className="flex justify-center gap-1" role="group" aria-label="Move map under pin">
            {[['north',ArrowUp],['west',ArrowLeft],['south',ArrowDown],['east',ArrowRight]].map(([direction,Icon])=>
              <button key={direction} type="button" className="flex h-11 w-11 items-center justify-center rounded-pill surface-control focus-visible:outline focus-visible:outline-2"
                aria-label={`Pan map ${direction}`} onClick={()=>requestDriverMapPin(host,`pan-${direction}`)}><Icon aria-hidden="true" size={17}/></button>)}
          </div>
        </div>}
        {message&&<p className="px-1 text-xs text-muted-foreground" role="status">{message}</p>}
      </div>
    </AppMapSheet>
  </>;
}
