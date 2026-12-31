import {useEffect,useRef} from 'react';
import {DRIVER_MAP_PIN_EVENT,readDriverMapPoint} from './driverMapPin';
import {cameraSelectionKey,getCameraBounds,getMapFramePadding,MAP_FRAME_OVERLAYS} from './appMapCamera';
// Scope comes from the existing Console lens. Camera owns presentation only.
export function useAppCameraIntent({element,focusLocation,radiusKm,selection,routes,points,fit,pan,subscribeManual,cancelMotion,readView,restoreView,adjustView,previewView}) {
  const latest=useRef(null), manual=useRef(false), current=useRef(null), framed=useRef(false), paddingRef=useRef(null),previousView=useRef(null),wasSelected=useRef(false);
  latest.current={element,focusLocation,radiusKm,selection,routes,points,fit,pan,cancelMotion,readView,restoreView,adjustView,previewView};
  const frameSignature=(el,padding)=>{const r=el.getBoundingClientRect();return JSON.stringify([padding,Math.round(r.width),Math.round(r.height)]);};
  const key=cameraSelectionKey(selection,routes||[]);
  const stableLat=key==='overview'?focusLocation?.lat:null, stableLng=key==='overview'?focusLocation?.lng:null;
  const selectedLat=selection?.data?.lat,selectedLng=selection?.data?.lng;
  const routeCoordinates=(routes||[]).map(route=>route.positions?.map(point=>point.join(",")).join(";")).join("|");
  // The selection identity (or route identity), never array identity or polling, establishes a new camera intent.
  useEffect(()=>{
    if(!element || !focusLocation)return;
    const apply=(override=null)=>{
      const v=latest.current;
      if(!v.element.getBoundingClientRect().width || !v.element.getBoundingClientRect().height)return;
      const center=override||v.focusLocation;
      const bounds=getCameraBounds({center,radiusKm:v.radiusKm,selection:override?null:v.selection,routes:override?[]:(v.routes||[]),points:override?[]:(v.points||[])});
      const padding=getMapFramePadding(v.element);
      paddingRef.current=frameSignature(v.element,padding);framed.current=true;
      v.fit(bounds,padding);
    };
    const cancelCamera=cancelMotion; // belongs to this map instance
    const selected=Boolean(latest.current.selection);
    if(selected&&!wasSelected.current)previousView.current=latest.current.readView?.()||null;
    const returning=!selected&&wasSelected.current?previousView.current:null;
    if(!selected)previousView.current=null;
    wasSelected.current=selected;
    manual.current=Boolean(returning);current.current=key;framed.current=false;paddingRef.current=null;
    const timer=setTimeout(()=>{
      if(returning){latest.current.restoreView?.(returning);framed.current=true;}
      else apply();
    },80);
    const unsubscribe=subscribeManual?.(()=>{manual.current=true;clearTimeout(timer);latest.current.cancelMotion?.();});
    const settled=()=>{if(!manual.current && framed.current && paddingRef.current!==frameSignature(element,getMapFramePadding(element)))apply();};
    const root=element.closest('.app-map-mobile, .app-map-desktop');
    let layoutTimer;
    const schedule=()=>{clearTimeout(layoutTimer);layoutTimer=setTimeout(settled,320);};
    const observer=typeof ResizeObserver==='function'?new ResizeObserver(schedule):null;
    observer?.observe(element);
    const observed=new Set();
    const sync=()=>{
      const nodes=Array.from(root?.querySelectorAll(MAP_FRAME_OVERLAYS)||[]);
      for(const node of observed)if(!nodes.includes(node)){observer?.unobserve(node);observed.delete(node);schedule();}
      for(const node of nodes)if(!observed.has(node)){observed.add(node);observer?.observe(node);schedule();}
    };
    sync();
    const mutations=root&&typeof MutationObserver==='function'?new MutationObserver(sync):null;
    mutations?.observe(root,{childList:true,subtree:true});
    window.addEventListener('resize',schedule);
    const recenter=event=>{manual.current=false;clearTimeout(timer);apply(event.detail?.center||null);};
    const iviCamera=event=>{
      const {origin,action,complete}=event.detail||{},v=latest.current;
      if(!origin?.contains(element)||origin.id!=='main-content'||typeof complete!=='function'||!v.readView?.())return;
      clearTimeout(timer);clearTimeout(layoutTimer);v.cancelMotion?.();
      if(action==='fit-view'||action==='fit-route'){
        if(action==='fit-route'&&!v.routes?.length){complete(false);return;}
        manual.current=false;apply();complete(framed.current);return;
      }
      manual.current=true;complete(v.adjustView?.(action)===true);
    };
    let beforeDriverPin=null;
    const driverPin=event=>{
      const {origin,action,center,complete}=event.detail||{},v=latest.current;
      if(origin!==root||typeof complete!=='function')return;
      if(action==='resume'&&!beforeDriverPin){
        manual.current=false;clearTimeout(timer);clearTimeout(layoutTimer);v.cancelMotion?.();apply();complete(framed.current);
      }else if(action==='begin'){
        if(beforeDriverPin)return;
        const view=v.readView?.(),point=readDriverMapPoint(view);
        if(!point)return;
        beforeDriverPin={view,manual:manual.current};
        clearTimeout(timer);clearTimeout(layoutTimer);v.cancelMotion?.();manual.current=true;
        complete({point,element:v.element});
      }else if(beforeDriverPin&&/^pan-(north|south|east|west)$/.test(action)){
        complete(v.adjustView?.(action)===true);
      }else if(beforeDriverPin&&action==='preview'){
        const point=readDriverMapPoint({center});
        if(!point||!v.previewView)return;
        v.cancelMotion?.();complete(v.previewView(point)===true);
      }else if(beforeDriverPin&&action==='inspect'){
        complete(readDriverMapPoint(v.readView?.()));
      }else if(beforeDriverPin&&action==='confirm'){
        const point=readDriverMapPoint(v.readView?.());
        if(!point)return;
        beforeDriverPin=null;
        complete(point);
      }else if(beforeDriverPin&&action==='center'){
        const point=readDriverMapPoint({center});
        if(!point)return;
        beforeDriverPin=null;
        v.cancelMotion?.();v.pan?.(point,getMapFramePadding(v.element));complete(point);
      }else if(beforeDriverPin&&action==='cancel'){
        const prior=beforeDriverPin;
        beforeDriverPin=null;manual.current=prior.manual;v.cancelMotion?.();v.restoreView?.(prior.view);
      }
    };
    root?.addEventListener(DRIVER_MAP_PIN_EVENT,driverPin);
    window.addEventListener('ivi-map-camera',iviCamera);
    window.addEventListener('app-map-sheet-settled',settled);
    window.addEventListener('recenter-map',recenter);
    return ()=>{clearTimeout(timer);clearTimeout(layoutTimer);observer?.disconnect();mutations?.disconnect();window.removeEventListener('resize',schedule);unsubscribe?.();root?.removeEventListener(DRIVER_MAP_PIN_EVENT,driverPin);window.removeEventListener('app-map-sheet-settled',settled);window.removeEventListener('recenter-map',recenter);window.removeEventListener('ivi-map-camera',iviCamera);cancelCamera?.();};
  // The scoped center and selection ID are the deliberate navigation inputs.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  },[element,key,stableLat,stableLng,radiusKm]);
  useEffect(()=>{
    if(!element || manual.current || current.current!==key || !framed.current || key==='overview')return;
    const v=latest.current;
    const padding=getMapFramePadding(element);
    // Moving connected units must not pull the other endpoint under the sheet.
    // Reframe the relationship, rather than panning to its first coordinate.
    if(v.routes?.length){
      v.fit(getCameraBounds({center:v.focusLocation,radiusKm:v.radiusKm,selection:v.selection,routes:v.routes,points:v.points}),padding);
    }else if(Number.isFinite(selectedLat)&&Number.isFinite(selectedLng))v.pan?.({lat:selectedLat,lng:selectedLng},padding);
  },[element,key,routeCoordinates,selectedLat,selectedLng]);
}
