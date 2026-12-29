import {getMapFramePadding} from '../MapRefiner/appMapCamera';
import {DRIVER_MAP_PIN_EVENT} from '../MapRefiner/driverMapPin';

export const FOLLOW_ZOOM=16;
export const mapFollowCenter=(map,point,zoom,pad)=>map.unproject(
  map.project(point,zoom).add([(pad.right-pad.left)/2,(pad.bottom-pad.top)/2]),zoom
);

export function createReplayFollow(map,reducedMotion){
  const target=map.getContainer();
  const host=target.closest('.app-map-mobile,.app-map-desktop');
  let following=true,started=false,readyAt=0,lastCheck=0,remembered=null,now=0,disposed=false;
  const setState=()=>{target.dataset.motionFollow=following?'active':'suspended';};
  const syncZoom=()=>{target.dataset.motionZoom=String(map.getZoom());};
  map.on('zoomend',syncZoom);syncZoom();
  setState();
  const button=document.createElement('button');
  button.type='button';button.className='map-follow-resume';
  button.textContent='Follow ambulance';button.hidden=true;
  host?.querySelector('[data-replay-follow-slot]')?.append(button);
  const resume=()=>{
    if(disposed)return;
    following=true;started=false;button.hidden=true;setState();
    if(remembered)update(remembered,now,true);
  };
  const suspend=()=>{
    if(!following)return;
    following=false;button.hidden=false;delete target.dataset.motionClose;setState();
    map.stop();
  };
  const keyboard=event=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-','=','PageUp','PageDown'].includes(event.key))suspend();};
  const pinEvent=event=>{if(event.detail?.action==='resume')requestAnimationFrame(resume);};
  map.on('dragstart',suspend);
  target.addEventListener('wheel',suspend,{passive:true});
  target.addEventListener('keydown',keyboard);
  target.addEventListener('dblclick',suspend);
  host?.addEventListener(DRIVER_MAP_PIN_EVENT,pinEvent);
  button.addEventListener('click',resume);
  function update(state,time,force=false){
    remembered=state;now=time;
    if(host?.dataset.mapLocationSetup||host?.dataset.mapManualFocus){
      delete target.dataset.motionClose;
      return;
    }
    if(!following||(!state.playing&&!force)){
      delete target.dataset.motionClose;
      return;
    }
    if(!started){
      started=true;
      const zoom=Math.min(map.getMaxZoom(),Math.max(FOLLOW_ZOOM,map.getZoom()));
      const padding=getMapFramePadding(target);
      const center=mapFollowCenter(map,state.point,zoom,padding);
      if(reducedMotion.matches)map.setView(center,zoom,{animate:false});
      else map.flyTo(center,zoom,{duration:.65});
      readyAt=time+(reducedMotion.matches?0:690);
    }
    if(state.close)target.dataset.motionClose='true';
    else delete target.dataset.motionClose;
    if(time<readyAt||time-lastCheck<380||state.delayed)return;
    lastCheck=time;
    const p=getMapFramePadding(target);
    map.panInside(state.point,{
      paddingTopLeft:[p.left+12,p.top+12],paddingBottomRight:[p.right+12,p.bottom+12],
      animate:!reducedMotion.matches,duration:.32,
    });
  }
  return {update,destroy(){
    disposed=true;map.off('zoomend',syncZoom);
    map.off('dragstart',suspend);
    target.removeEventListener('wheel',suspend);
    target.removeEventListener('keydown',keyboard);
    target.removeEventListener('dblclick',suspend);
    host?.removeEventListener(DRIVER_MAP_PIN_EVENT,pinEvent);
    button.removeEventListener('click',resume);
    button.remove();
    delete target.dataset.motionFollow;delete target.dataset.motionClose;delete target.dataset.motionZoom;
  }};
}
