import {useEffect,useMemo,useState} from 'react';
import {getMappedDemoRide} from '../../demo/osm/lagosDemoMap';
import {distanceKm,matchesAssignedUnit,toMapPoint} from './mapViewModel';

// A fictional demo route, not replayed production GPS or map-provider output.
export const DEMO_RIDE_ID='00000000-1111-4000-8000-000000000103';
export const REPLAY_SECONDS=24;
const FIXED_PATH=[
  {lat:6.5120,lng:3.3960}, {lat:6.5119,lng:3.3930},
  {lat:6.5144,lng:3.3913}, {lat:6.5149,lng:3.3882},
  {lat:6.5180,lng:3.3870}, {lat:6.5187,lng:3.3835},
  {lat:6.5223,lng:3.3828}, {lat:6.5228,lng:3.3804},
];
// Format the exact values shown by the replay panel; never extrapolate.
export const rideDistanceParts=meters=>meters===null?['—','']:meters<1000?[Math.round(meters),'m']:[(meters/1000).toFixed(meters<10000?1:0),'km'];
export const RECORDED_REPLAY_NOTE='Practice replay starts at pickup. The recorded request does not change.';
const pair=point=>[point.lat,point.lng];

export function getReplayEligibility({enabled,blocked,role,request,unit,hospital,ownAssignment=false,requireMappedRoad=false}){
  if(!enabled||blocked||!request||request.id!==DEMO_RIDE_ID||request.service_type!=='ambulance'||
      !['accepted','in_progress','arrived'].includes(request.status)||!request.patient_acknowledged_arrival_at||
      !matchesAssignedUnit(request,unit)||request.hospital_id!==hospital?.id||
      !(role==='driver'?ownAssignment:['admin','org_admin','dispatcher'].includes(role)))return null;
  const destination=toMapPoint(hospital);
  return destination&&(!requireMappedRoad||getMappedDemoRide(destination))?{requestId:request.id,unitId:unit.id,destination}:null;
}

export function getSimulationFrame(second,destination,mappedRoad=null){
  const time=Math.min(REPLAY_SECONDS,Math.max(0,second));
  const arrived=time>=REPLAY_SECONDS;
  const delayed=time>=8&&time<12;
  const points=mappedRoad||[...FIXED_PATH,destination];
  const distances=points.slice(1).map((point,index)=>distanceKm(points[index],point)*1000);
  const total=distances.reduce((a,b)=>a+b,0);
  // Hold the last simulated ping while signal is delayed, then catch up at recovery.
  const fraction=(delayed?7:time)/REPLAY_SECONDS;
  const traveled=total*fraction;
  let segment=0, offset=traveled;
  while(segment<distances.length-1&&offset>distances[segment])offset-=distances[segment++];
  const progress=distances[segment]?offset/distances[segment]:0;
  const a=points[segment], b=points[segment+1];
  const point=arrived?points.at(-1):{lat:a.lat+(b.lat-a.lat)*progress,lng:a.lng+(b.lng-a.lng)*progress};
  const minutesRemaining=delayed?null:Math.ceil((REPLAY_SECONDS-time)/3);
  return {time,point,arrived,delayed,minutesRemaining,distanceRemaining:delayed?null:Math.round(total-traveled),
    traveledPositions:arrived?[]:[...points.slice(0,segment+1).map(pair),pair(point)],
    elapsedMinutes:Math.floor(time/3),signal:arrived?(mappedRoad?'Practice route complete':'Facility reached'):delayed?'Signal delayed':time>=12&&time<15?'Signal restored':'En route',
    positions:arrived?[]:[pair(point),...points.slice(segment+1).map(pair)]};
}

export function useSimulatedRide(input,scope){
  const eligible=getReplayEligibility(input);
  const key=eligible?JSON.stringify([scope,eligible.requestId,eligible.unitId,eligible.destination]):null;
  const [play,setPlay]=useState(null);
  const active=key&&play?.key===key?play:null;
  useEffect(()=>{setPlay(previous=>previous?.key===key?previous:null);},[key]);
  useEffect(()=>{
    if(!active?.playing)return;
    const timer=setInterval(()=>setPlay(current=>{
      if(current?.key!==key||!current.playing)return current;
      const second=Math.min(REPLAY_SECONDS,current.second+1);
      return {...current,second,playing:second<REPLAY_SECONDS};
    }),1000);
    return()=>clearInterval(timer);
  },[active?.playing,key]);
  const mappedRoad=useMemo(()=>getMappedDemoRide(eligible?.destination),[eligible?.destination.lat,eligible?.destination.lng]); // eslint-disable-line react-hooks/exhaustive-deps
  const mappedRoadPositions=useMemo(()=>mappedRoad?.map(pair),[mappedRoad]);
  const frame=useMemo(()=>active?getSimulationFrame(active.second,eligible.destination,mappedRoad):null,[active,eligible?.destination.lat,eligible?.destination.lng,mappedRoad]); // eslint-disable-line react-hooks/exhaustive-deps
  if(!eligible)return null;
  return {...eligible,frame,mappedRoad:Boolean(mappedRoad),mappedRoadPositions,playing:Boolean(active?.playing),
    toggle:()=>setPlay(current=>current?.key===key&&current.second<REPLAY_SECONDS
      ?{...current,playing:!current.playing}:{key,second:0,playing:true}),
    reset:()=>setPlay(null)};
}
