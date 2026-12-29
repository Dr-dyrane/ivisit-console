import {useEffect,useRef} from 'react';
import {useMap} from 'react-leaflet';
import {leafletCameraAlive} from '../MapRefiner/LeafletMapRefiner';
import {buildProviderVectorStyle,OSM_VECTOR_ATTRIBUTION} from './providerVectorStyle';
import {prefersReducedMapMotion} from '../MapRefiner/appMapCamera';

// Make vector rendering lazy and optional. Leaflet remains the only owner
// of hit-testing, overlays, routes, clustering and camera intent. Unlike an
// interactive second map, this backing canvas cannot steal input or focus.
const loadVector = () => Promise.all([import('maplibre-gl'),import('maplibre-gl/dist/maplibre-gl.css')]);
const STARTUP_BUDGET = 3200;
const getViewport = map => {
  const {lat,lng}=map.getCenter();
  // Leaflet uses 256px tiles vs MapLibre's 512px coordinate world.
  return {center:[lng,lat],zoom:Math.max(0,map.getZoom()-1)};
};

export function LeafletVectorBasemap({theme,onReady,onUnavailable}) {
  const map=useMap();
  const engine=useRef(null),themeRef=useRef(theme),callbacks=useRef({onReady,onUnavailable});
  callbacks.current={onReady,onUnavailable};
  themeRef.current=theme;
  useEffect(()=>{
    let cancelled=false,failed=false,ready=false,frame=0,host=null,gl=null,attributed=false;
    const alive=()=>!cancelled&&!failed&&leafletCameraAlive(map);
    const unavailable=()=>{
      if(cancelled||failed)return;
      failed=true;callbacks.current.onUnavailable();
    };
    const timer=setTimeout(unavailable,STARTUP_BUDGET);
    const jump=()=>{
      cancelAnimationFrame(frame);
      frame=requestAnimationFrame(()=>{
        if(!alive()||!gl)return;
        try{gl.jumpTo(getViewport(map));}catch{unavailable();}
      });
    };
    const animateZoom=event=>{
      if(!alive()||!gl)return;
      try{
        gl.easeTo({center:[event.center.lng,event.center.lat],zoom:Math.max(0,event.zoom-1),
          duration:prefersReducedMapMotion()?0:250});
      }catch{unavailable();}
    };
    const resize=()=>{
      if(!alive()||!gl)return;
      try{gl.resize();jump();}catch{unavailable();}
    };
    loadVector().then(([module])=>{
      if(!alive())return;
      const Map = module.Map || module.default?.Map;
      if(!Map)return unavailable();
      const target=map.getContainer();
      host=document.createElement('div');
      host.className='ivisit-vector-backing';
      // MapLibre's own stylesheet marks its host relative. Size and stacking
      // must be explicit so the canvas covers the full Leaflet viewport.
      Object.assign(host.style,{position:'absolute',inset:'0',zIndex:'0',pointerEvents:'none'});
      host.setAttribute('aria-hidden','true');
      // MapLibre uses an absolute non-interactive sibling of Leaflet's
      // transformed pane, so a Leaflet teardown cannot remove its canvas twice.
      target.prepend(host);
      try {
        gl=new Map({
          container:host,style:buildProviderVectorStyle(themeRef.current),
          ...getViewport(map),interactive:false,attributionControl:false,
          dragRotate:false,pitchWithRotate:false,bearing:0,pitch:0,
          maxPitch:0,renderWorldCopies:true,trackResize:false,
          fadeDuration:0,cancelPendingTileRequestsWhileZooming:true,
        });
        gl.getCanvas().tabIndex=-1;
        engine.current=gl;
        const show=()=>{
          if(!alive()||ready||!gl.areTilesLoaded())return;
          ready=true;clearTimeout(timer);
          map.attributionControl?.addAttribution(OSM_VECTOR_ATTRIBUTION);
          attributed=true;
          callbacks.current.onReady();
        };
        // A background color alone is not a ready geographic map.
        // A source/network/style/context failure promptly starts raster fallback.
        gl.on('idle',show);
        gl.on('error',unavailable);
        gl.on('webglcontextlost',unavailable);
        map.on('move zoom zoomend',jump);
        map.on('zoomanim',animateZoom);
        map.on('resize',resize);
      }catch{unavailable();}
    }).catch(unavailable);
    return()=>{
      cancelled=true;clearTimeout(timer);cancelAnimationFrame(frame);
      map.off('move zoom zoomend',jump);
      map.off('zoomanim',animateZoom);
      map.off('resize',resize);
      if(attributed)map.attributionControl?.removeAttribution(OSM_VECTOR_ATTRIBUTION);
      engine.current=null;
      try{gl?.remove();}catch{/* A lost context is already unavailable. */}
      host?.remove();
    };
  },[map]);
  useEffect(()=>{
    if(engine.current) {
      try{engine.current.setStyle(buildProviderVectorStyle(theme));}
      catch{callbacks.current.onUnavailable();}
    }
  },[theme]);
  return null;
}
