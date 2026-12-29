import {useEffect,useMemo,useRef} from 'react';
import {useMap} from 'react-leaflet';
import L from 'leaflet';
import {createRoadSampler,roadProgress,createReplayClock,blendHeading} from './replayMotion';
import {createReplayFollow} from './replayFollow';
import {replayVehicleHtml} from './replayVehicleArt';
import './LeafletReplayMotion.css';

export function LeafletReplayMotion({route,vehicle,arrivalGroup,onOpenGroup,onSelect}){
  const map=useMap();
  const sample=useMemo(()=>createRoadSampler(route.positions),[route.positions]);
  const current=useRef(null);
  current.current={...route.motion,vehicle,arrivalGroup,onOpenGroup,onSelect};
  const showVehicle=Boolean(vehicle);
  useEffect(()=>{
    const first=sample(0);
    if(!first)return undefined;
    const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
    const follow=createReplayFollow(map,reduced);
    const routeDepth=L.polyline([],{color:'#0f1823',weight:8,opacity:.6,interactive:false}).addTo(map);
    const ahead=L.polyline(first.ahead,{color:'#e66370',weight:4,opacity:.91,interactive:false}).addTo(map);
    const trail=L.polyline([],{color:'#9bafc1',weight:3,opacity:.63,dashArray:'4 7',interactive:false}).addTo(map);
    const marker=showVehicle?L.marker(first.point,{
      title:'Simulated ambulance',alt:'Simulated ambulance',zIndexOffset:500,
      icon:L.divIcon({className:'map-motion-unit',iconSize:[44,44],iconAnchor:[22,22],
        html:replayVehicleHtml}),
    }).addTo(map):null;
    marker?.on('click',()=>{
      const state=current.current;
      if(state.arrived&&state.arrivalGroup)state.onOpenGroup(state.arrivalGroup);
      else if(state.vehicle)state.onSelect?.('ambulance',state.vehicle);
    });
    const clock=createReplayClock();
    let animation,second=-1,lastLine=0,lastFrame=null,lastProgress=-1,lastLineProgress=-1,heading=null;
    const draw=now=>{
      const state=current.current;
      if(second!==state.second){
        if(state.second<second)heading=null;
        second=state.second;
        const delayed=second>=8&&second<12;
        ahead.setStyle({color:delayed?'#e2ad5f':'#e66370',dashArray:delayed?'5 7':null});
      }
      const phase=clock(second,state.playing,now);
      const drawTime=reduced.matches?second:Math.min(24,phase);
      const whole=Math.floor(drawTime);
      const progress=state.arrived?1:roadProgress(whole,drawTime-whole,reduced.matches);
      const p=sample(progress);
      const dt=lastFrame===null?0:Math.min(.05,(now-lastFrame)/1000);
      lastFrame=now;
      follow.update({point:p.point,playing:state.playing,close:state.close,delayed:second>=8&&second<12},now);
      if(lastProgress!==progress)marker?.setLatLng(p.point);
      if(heading===null||reduced.matches)heading=p.heading;
      else if(state.playing&&(lastProgress!==progress||Math.abs(((p.heading-heading)%360+540)%360-180)>.1)){
        if(!(whole>=7&&whole<12))heading=blendHeading(heading,p.heading,dt);
      }
      const art=marker?.getElement()?.querySelector('.map-motion-vehicle');
      if(art)art.style.transform='rotate('+heading+'deg)';
      lastProgress=progress;
      // Update vector paint independently so every animation frame can move the vehicle.
      if(lastLineProgress!==progress&&(now-lastLine>=31||state.arrived)){
        lastLine=now;lastLineProgress=progress;
        routeDepth.setLatLngs(state.close&&progress<1?p.ahead:[]);
        ahead.setLatLngs(progress<1?p.ahead:[]);
        trail.setLatLngs(p.trail);
      }
      animation=requestAnimationFrame(draw);
    };
    animation=requestAnimationFrame(draw);
    return()=>{cancelAnimationFrame(animation);follow.destroy();marker?.remove();routeDepth.remove();ahead.remove();trail.remove();};
  },[map,sample,showVehicle]);
  return null;
}
