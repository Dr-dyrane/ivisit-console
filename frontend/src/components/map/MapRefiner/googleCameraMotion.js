import {prefersReducedMapMotion} from './appMapCamera';

// Camera-only motion: one projected pan/zoom, with no independent zoom
// animation competing with an arriving route or another sheet detent.
export const MAP_CAMERA_DURATION_MS=560;
export function projectedFit(nw,se,size,padding,minZoom=0,maxZoom=20){
  const width=Math.max(1,size.width-padding.left-padding.right);
  const height=Math.max(1,size.height-padding.top-padding.bottom);
  const spanX=Math.max(Math.abs(se.x-nw.x),1e-9),spanY=Math.max(Math.abs(se.y-nw.y),1e-9);
  const zoom=Math.max(minZoom,Math.min(maxZoom,Math.floor(Math.log2(Math.min(width/spanX,height/spanY)))));
  const scale=2**zoom;
  return {x:(nw.x+se.x)/2+(padding.right-padding.left)/(2*scale),
    y:(nw.y+se.y)/2+(padding.bottom-padding.top)/(2*scale),zoom};
}
const mix=(a,b,t)=>a+(b-a)*t;
// Smooth acceleration and deceleration, no overshoot outside the fit frame.
export const cameraEase=t=>t*t*(3-2*t);
export function createGoogleCameraMotion(map,maps,{raf=requestAnimationFrame,caf=cancelAnimationFrame,now=()=>performance.now(),reduced=prefersReducedMapMotion}={}){
  let frame=null,target=null;
  const cancel=()=>{if(frame!==null)caf(frame);frame=null;target=null;};
  const projection=()=>map.getProjection();
  const project=(point)=>projection()?.fromLatLngToPoint(new maps.LatLng(point.lat,point.lng));
  const move=(to)=>{
    const p=projection(),center=map.getCenter(),zoom=map.getZoom();
    if(!p||!center||!Number.isFinite(zoom)||!to)return false;
    const from=p.fromLatLngToPoint(center);
    const equivalent=target&&Math.abs(target.zoom-to.zoom)<.01&&Math.hypot(target.x-to.x,target.y-to.y)*2**to.zoom<2;
    if(equivalent)return true;
    cancel();target=to;
    const paint=(t)=>{
      const progress=cameraEase(t);
      const center=p.fromPointToLatLng(new maps.Point(mix(from.x,to.x,progress),mix(from.y,to.y,progress)));
      if(center)map.moveCamera({center,zoom:mix(zoom,to.zoom,progress)});
    };
    if(reduced()||Math.hypot(from.x-to.x,from.y-to.y)*2**to.zoom<2&&Math.abs(zoom-to.zoom)<.01){paint(1);target=null;return true;}
    const start=now();
    const tick=(timestamp)=>{
      const t=Math.max(0,Math.min(1,(timestamp-start)/MAP_CAMERA_DURATION_MS));
      paint(t);
      if(t<1)frame=raf(tick);else{frame=null;target=null;}
    };
    frame=raf(tick);return true;
  };
  return {
    cancel,
    fit(bounds,padding){
      const nw=project({lat:bounds.north,lng:bounds.west}),se=project({lat:bounds.south,lng:bounds.east});
      if(!nw||!se)return false;
      const size=map.getDiv().getBoundingClientRect();
      if(!size.width||!size.height)return false;
      return move(projectedFit(nw,se,size,padding,map.get('minZoom')??0,map.get('maxZoom')??20));
    },
    restore(view){
      const center=project(view.center);
      if(!center||!Number.isFinite(view.zoom))return false;
      return move({x:center.x,y:center.y,zoom:view.zoom});
    },
    pan(point,padding){
      const center=project(point),zoom=map.getZoom();
      if(!center||!Number.isFinite(zoom))return false;
      const scale=2**zoom;
      return move({x:center.x+(padding.right-padding.left)/(2*scale),y:center.y+(padding.bottom-padding.top)/(2*scale),zoom});
    }
  };
}
