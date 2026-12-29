import {useEffect,useMemo,useRef} from 'react';
import {useMap} from '@vis.gl/react-google-maps';
import {createRoadSampler,roadProgress,createReplayClock,blendHeading} from './replayMotion';
import {replayVehicleHtml} from './replayVehicleArt';
import {getMapFramePadding} from '../MapRefiner/appMapCamera';
import './LeafletReplayMotion.css';

const toGoogle=([lat,lng])=>({lat,lng});
const signalIcons=[{icon:{path:'M 0,-1 0,1',strokeOpacity:1,scale:2},offset:'0',repeat:'10px'}];

export function GoogleReplayMotion({route,vehicle,onSelect}){
  const map=useMap(),showVehicle=Boolean(vehicle);
  const sample=useMemo(()=>createRoadSampler(route.positions),[route.positions]);
  const current=useRef(null);
  current.current={...route.motion,onSelect};
  useEffect(()=>{
    const g=window.google?.maps,first=sample(0);
    if(!map||!g||!first)return undefined;
    const element=map.getDiv(), host=element.closest('.app-map-mobile,.app-map-desktop');
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const line=(strokeColor,strokeWeight,strokeOpacity,zIndex)=>new g.Polyline({map,strokeColor,strokeWeight,strokeOpacity,zIndex,clickable:false});
    const ahead=line('#e66370',4,.91,23),depth=line('#0f1823',8,.6,21),trail=line('#9bafc1',3,0,22);
    trail.setOptions({icons:[{icon:{path:'M 0,-1 0,1',strokeOpacity:.63,scale:1.6},offset:'0',repeat:'9px'}]});
    let point=first.point;
    const vehicleEl=document.createElement('button');
    vehicleEl.type='button';vehicleEl.className='map-motion-unit map-google-motion-unit';
    vehicleEl.setAttribute('aria-label','Simulated ambulance');
    vehicleEl.innerHTML=replayVehicleHtml;
    const art=vehicleEl.querySelector('.map-motion-vehicle');
    const choose=()=>current.current.onSelect?.();
    vehicleEl.addEventListener('click',choose);
    class VehicleOverlay extends g.OverlayView{
      onAdd(){this.getPanes()?.overlayMouseTarget?.append(vehicleEl);g.OverlayView.preventMapHitsAndGesturesFrom(vehicleEl);}
      draw(){
        const screen=this.getProjection()?.fromLatLngToDivPixel(new g.LatLng(toGoogle(point)));
        if(screen){vehicleEl.style.left=screen.x+'px';vehicleEl.style.top=screen.y+'px';}
      }
      onRemove(){vehicleEl.remove();}
    }
    const overlay=showVehicle?new VehicleOverlay():null;
    overlay?.setMap(map);
    const followButton=document.createElement('button');
    followButton.type='button';followButton.className='map-follow-resume';followButton.textContent='Follow ambulance';followButton.hidden=true;
    host?.querySelector('[data-replay-follow-slot]')?.append(followButton);
    let following=true,started=false,check=0;
    const manual=()=>{if(!showVehicle)return;following=false;followButton.hidden=false;};
    const keys=e=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-','=','PageUp','PageDown'].includes(e.key))manual();};
    const drag=map.addListener('dragstart',manual);
    const refocus=()=>{following=true;started=false;followButton.hidden=true;};
    followButton.addEventListener('click',refocus);
    element.addEventListener('wheel',manual,{passive:true});
    element.addEventListener('dblclick',manual);
    element.addEventListener('keydown',keys);
    const clock=createReplayClock();
    let raf,last=null,heading=null,lastProgress=-1,lastLine=-1,timeOfLine=0,lastSignal=null,prevSecond=-1;
    const draw=now=>{
      const state=current.current;
      if(state.second<prevSecond){heading=null;started=false;}
      prevSecond=state.second;
      const phase=clock(state.second,state.playing,now);
      const time=reduced.matches?state.second:Math.min(24,phase);
      const whole=Math.floor(time),progress=state.arrived?1:roadProgress(whole,time-whole,reduced.matches);
      const p=sample(progress),dt=last===null?0:Math.min(.05,(now-last)/1000);
      last=now;
      const delayed=state.second>=7&&state.second<12;
      if(progress!==lastProgress){point=p.point;overlay?.draw();}
      if(heading===null||reduced.matches)heading=p.heading;
      else if(state.playing&&!delayed)heading=blendHeading(heading,p.heading,dt);
      if(art)art.style.transform='rotate('+heading+'deg)';
      lastProgress=progress;
      if(lastSignal!==delayed){
        lastSignal=delayed;
        ahead.setOptions({strokeColor:delayed?'#e2ad5f':'#e66370',strokeOpacity:delayed?0:.91,icons:delayed?signalIcons:[]});
      }
      if(lastLine!==progress&&(now-timeOfLine>32||state.arrived)){
        lastLine=progress;timeOfLine=now;
        depth.setPath(state.close&&progress<1?p.ahead.map(toGoogle):[]);
        ahead.setPath(progress<1?p.ahead.map(toGoogle):[]);
        trail.setPath(progress>0?p.trail.map(toGoogle):[]);
      }
      if(showVehicle&&following&&!host?.dataset.mapManualFocus&&!host?.dataset.mapLocationSetup&&(state.playing||!started)&&!delayed&&now-check>450&&overlay){
        check=now;
        const projection=overlay.getProjection(), pixel=projection?.fromLatLngToContainerPixel(new g.LatLng(toGoogle(point)));
        const pad=getMapFramePadding(element),w=element.clientWidth,h=element.clientHeight;
        if(!started){map.setZoom(Math.max(16,map.getZoom()||0));started=true;}
        if(pixel&&(!map.getBounds()?.contains(toGoogle(point))||pixel.x<pad.left||pixel.x>w-pad.right||pixel.y<pad.top||pixel.y>h-pad.bottom)){
          const target=projection.fromContainerPixelToLatLng(new g.Point(pixel.x+(pad.right-pad.left)/2,pixel.y+(pad.bottom-pad.top)/2));
          if(target){if(reduced.matches)map.setCenter(target);else map.panTo(target);}
        }
      }
      raf=requestAnimationFrame(draw);
    };
    raf=requestAnimationFrame(draw);
    return()=>{
      cancelAnimationFrame(raf);ahead.setMap(null);depth.setMap(null);trail.setMap(null);overlay?.setMap(null);
      drag.remove();followButton.remove();element.removeEventListener('wheel',manual);element.removeEventListener('dblclick',manual);element.removeEventListener('keydown',keys);
      vehicleEl.removeEventListener('click',choose);
    };
  },[map,sample,showVehicle]);
  return null;
}
