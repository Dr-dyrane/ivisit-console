import React, {useCallback, useLayoutEffect, useRef, useState} from 'react';
import {createPortal} from 'react-dom';
import {MapLocationSetup} from './MapLocationSetup';
import {MapLocationChrome} from './MapLocationChrome';
import {useMapLocationLabel} from './useMapLocationLabel';
import {requestDriverMapPin} from './MapRefiner/driverMapPin';
import {LocateFixed, Navigation, RefreshCw} from 'lucide-react';

// Follow the sheet's actual top edge across content, detents and viewport sizes.
// Wide layouts leave the left island separate from the map's right controls.
export function MapFloatingControls({onRefresh,onLocate,refreshing=false,locating=false,privateLocationView=false,demo=true,operatorLocation,operatorStatus,requestOperatorLocation,children}) {
  const ref=useRef(null);
  const locateButton=useRef(null),manualButton=useRef(null),returnFocus=useRef(null);
  const [setup,setSetup]=useState(null);
  const [sheetLocationSlot,setSheetLocationSlot]=useState(null);
  const [savedLocationResult,setLocationResult]=useState(null);
  const setupMode=useRef(demo);
  const locationResult=savedLocationResult?.demo===demo?savedLocationResult:null;
  const label=useMapLocationLabel({demo,operatorLocation,operatorStatus,manualPin:locationResult,enabled:!privateLocationView});
  useLayoutEffect(()=>{setSetup(null);setLocationResult(null);},[demo]);
  const closeSetup=useCallback(message=>{
    setSetup(null);
    if(message?.clear){
      setLocationResult(null);
      requestAnimationFrame(()=>requestDriverMapPin(ref.current?.closest('.app-map-mobile,.app-map-desktop'),'resume'));
    }
    else if(message?.label)setLocationResult({...message,demo:setupMode.current});
    requestAnimationFrame(()=>(returnFocus.current||locateButton.current)?.focus({preventScroll:true}));
  },[]);
  const openSetup=useCallback(({isDemo,trigger})=>{
    const host=ref.current?.closest('.app-map-mobile,.app-map-desktop');
    if(!host||privateLocationView||host.dataset.mapLocationSetup)return;
    returnFocus.current=trigger;
    setupMode.current=isDemo;
    setSetup({host,canvas:null,demo:isDemo});
  },[privateLocationView]);
  const manualFocus=Boolean(locationResult?.point);
  useLayoutEffect(()=>{
    const host=ref.current?.closest('.app-map-mobile,.app-map-desktop');
    if(!host||!manualFocus)return;
    host.dataset.mapManualFocus='true';
    return ()=>{delete host.dataset.mapManualFocus;};
  },[manualFocus]);
  useLayoutEffect(()=>{
    const controls=ref.current, host=controls?.closest('.app-map-mobile,.app-map-desktop');
    if(!host)return;
    let frame=0;
    const observed=new Set();
    const update=()=>{
      const bounds=host.getBoundingClientRect();
      const slot=host.querySelector('[data-map-record-detail] [data-map-location-slot]')
        ||host.querySelector('.app-map-sheet-detail [data-map-location-slot]')
        ||host.querySelector('.driver-map-sheet [data-map-location-slot]')
        ||host.querySelector('[data-map-location-slot]');
      setSheetLocationSlot(slot);
      const sheets=[...host.querySelectorAll('[data-app-map-sheet]')].filter(sheet=>sheet.getBoundingClientRect().height>0);
      const sheet=sheets.find(node=>node.classList.contains('app-map-sheet-detail'))
        ||sheets.find(node=>node.classList.contains('driver-map-sheet'))
        ||sheets[0];
      const mobile=host.classList.contains('app-map-mobile');
      const telemetry=mobile?host.querySelector('[data-map-ride-island]'):null;
      const topDocked=mobile&&host.closest('.standalone-map[data-map-sheet-edge=top]');
      if(topDocked){
        controls.style.bottom='calc(env(safe-area-inset-bottom, 0px) + 68px)';
        controls.style.visibility='visible';controls.inert=false;
        return;
      }
      // Use layout coordinates, not an animated transform during map return.
      const legalClearance=mobile&&host.closest('.standalone-map')?32:12;
      const bottom=sheet ? Math.max(18,sheet.offsetHeight+(parseFloat(getComputedStyle(sheet).bottom)||0)+legalClearance):24;
      const room=bounds.height-bottom;
      const topChrome=host.closest('.standalone-map')?.querySelector('.app-map-back');
      const occupiedTop=Math.max(topChrome?topChrome.getBoundingClientRect().bottom-bounds.top+4:64,telemetry?telemetry.getBoundingClientRect().bottom-bounds.top+8:0);
      const hide=mobile&&room<occupiedTop+controls.offsetHeight;
      controls.style.bottom=`${mobile?bottom:Math.min(bottom,bounds.height-100)}px`;
      controls.inert=hide;
      controls.style.visibility=hide?'hidden':'visible';
      for(const node of (telemetry?[...sheets,telemetry]:sheets))if(!observed.has(node)){observed.add(node);resize?.observe(node);}
      for(const node of observed)if(!host.contains(node)){resize?.unobserve(node);observed.delete(node);}
    };
    const schedule=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(update);};
    const resize=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
    resize?.observe(host);
    const mutation=new MutationObserver(schedule);
    mutation.observe(host,{subtree:true,childList:true});
    window.addEventListener('app-map-sheet-settled',schedule);
    window.addEventListener('resize',schedule);
    schedule();
    return()=>{cancelAnimationFrame(frame);resize?.disconnect();mutation.disconnect();window.removeEventListener('app-map-sheet-settled',schedule);window.removeEventListener('resize',schedule);};
  },[]);
  const cls='map-floating-control map-matched-chrome flex h-11 w-11 items-center justify-center rounded-pill text-foreground transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-foreground/50 disabled:opacity-50';
  return <>
    {!privateLocationView&&sheetLocationSlot&&createPortal(<MapLocationChrome slot={sheetLocationSlot} buttonRef={manualButton}
      active={Boolean(locationResult?.point)} open={Boolean(setup)}
      label={label}
      onOpen={()=>openSetup({isDemo:demo,trigger:manualButton.current})}/>,sheetLocationSlot)}
    {setup&&setup.demo===demo&&createPortal(<MapLocationSetup host={setup.host} initialCanvas={setup.canvas} demo={setup.demo} currentPin={locationResult?.point?locationResult:null} operatorStatus={operatorStatus} requestOperatorLocation={requestOperatorLocation} onClose={closeSetup}/>,setup.host)}
    <div ref={ref} data-map-floating-controls className="absolute right-4 z-[120] flex items-center gap-2" style={{bottom:24}}>
    {children}
    {locationResult?.label&&<span className="sr-only" role="status">{locationResult.label}</span>}
    <div className="map-floating-pair flex items-center gap-2">
    <button type="button" className={cls+' map-floating-refresh'} onClick={onRefresh} disabled={refreshing} aria-busy={refreshing} aria-label={refreshing?'Refreshing map':'Refresh map'}><RefreshCw size={15} className={refreshing?'animate-spin':''}/></button>
    {(!sheetLocationSlot||privateLocationView)&&<button type="button" className={cls} ref={locateButton} onClick={onLocate} disabled={locating} aria-busy={locating} aria-label={privateLocationView?'Return to Demo operations':'My location'}>{privateLocationView?<Navigation size={19}/>:<LocateFixed size={19}/>}</button>}
    </div>
  </div>
  </>;
}
