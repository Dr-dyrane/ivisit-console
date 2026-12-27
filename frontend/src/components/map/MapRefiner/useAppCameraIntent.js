import {useEffect,useRef} from 'react';
import {cameraSelectionKey,getCameraBounds,getMapFramePadding} from './appMapCamera';
// Scope comes from the existing Console lens. Camera owns presentation only.
export function useAppCameraIntent({element,focusLocation,radiusKm,selection,routes,points,fit,pan,subscribeManual}) {
  const latest=useRef(null), manual=useRef(false), current=useRef(null), framed=useRef(false), paddingRef=useRef(null);
  latest.current={element,focusLocation,radiusKm,selection,routes,points,fit,pan};
  const key=cameraSelectionKey(selection,routes||[]);
  const stableLat=key==='overview'?focusLocation?.lat:null, stableLng=key==='overview'?focusLocation?.lng:null;
  const selectedLat=selection?.data?.lat,selectedLng=selection?.data?.lng;
  const routeLat=routes?.[0]?.positions?.[0]?.[0],routeLng=routes?.[0]?.positions?.[0]?.[1];
  // The selection identity (or route identity), never array identity or polling, establishes a new camera intent.
  useEffect(()=>{
    if(!element || !focusLocation)return;
    const apply=(override=null)=>{
      const v=latest.current;
      const center=override||v.focusLocation;
      const bounds=getCameraBounds({center,radiusKm:v.radiusKm,selection:override?null:v.selection,routes:override?[]:(v.routes||[]),points:override?[]:(v.points||[])});
      const padding=getMapFramePadding(v.element);
      paddingRef.current=JSON.stringify(padding);framed.current=true;
      v.fit(bounds,padding);
    };
    manual.current=false;current.current=key;framed.current=false;paddingRef.current=null;
    const timer=setTimeout(()=>apply(),80);
    const unsubscribe=subscribeManual?.(()=>{manual.current=true;clearTimeout(timer);});
    const settled=()=>{if(!manual.current && framed.current && paddingRef.current!==JSON.stringify(getMapFramePadding(element)))apply();};
    const recenter=event=>{manual.current=false;apply(event.detail?.center||null);};
    window.addEventListener('app-map-sheet-settled',settled);
    window.addEventListener('recenter-map',recenter);
    return ()=>{clearTimeout(timer);unsubscribe?.();window.removeEventListener('app-map-sheet-settled',settled);window.removeEventListener('recenter-map',recenter);};
  // The scoped center and selection ID are the deliberate navigation inputs.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[element,key,stableLat,stableLng,radiusKm]);
  useEffect(()=>{
    if(!element || manual.current || current.current!==key || !framed.current || key==='overview')return;
    const lat=routeLat??selectedLat, lng=routeLng??selectedLng;
    if(Number.isFinite(lat)&&Number.isFinite(lng))latest.current.pan?.({lat,lng},getMapFramePadding(element));
  },[element,key,routeLat,routeLng,selectedLat,selectedLng]);
}
