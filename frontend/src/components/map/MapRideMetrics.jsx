import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {Ambulance,Pause,Play,RotateCcw} from 'lucide-react';
import {rideDistanceParts as distanceParts} from './useSimulatedRide';
import { SpatialRecordGlyph } from '../console/SpatialRecordGlyph';
import {getRequestTracking} from './mapViewModel';
import {nearRoad} from './MapRefiner/routeCadence';
import './MapRideMetrics.css';

const RideContext=createContext(null);
const ReporterContext=createContext(null);
const idFor=request=>request?.id||request?.request_id;
const pointMatches=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&Math.hypot(a[0]-b[0],a[1]-b[1])<0.00035;
const validNumber=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0;
const activeStatuses=new Set(['accepted','in_progress','arrived']);

export function MapRideMetricsProvider({children, routes, request, provider, demo=false, replay=null, hospitals=[]}){
  const [byId,setById]=useState({});
  const report=useCallback((id,value)=>setById(previous=>{
    if(!value){if(!previous[id])return previous;const next={...previous};delete next[id];return next;}
    return {...previous,[id]:value};
  }),[]);
  const context=useMemo(()=>({byId,routes,request,provider,demo,replay,hospitals}),[byId,routes,request,provider,demo,replay,hospitals]);
  return <ReporterContext.Provider value={report}><RideContext.Provider value={context}>{children}</RideContext.Provider></ReporterContext.Provider>;
}
export const useRecordedReplayStatus=id=>{const replay=useContext(RideContext)?.replay;return Boolean(id&&replay?.requestId===id);};
export const useMapRideMetricReporter=()=>useContext(ReporterContext);

export function getRideMetrics(request, context={}, now=Date.now()){
  const id=idFor(request);
  if(!id||request.service_type!=='ambulance'||!activeStatuses.has(request.status)||['offered','expired','declined','completed','released'].includes(request.assignment_status)||!(request.ambulance_id||request.responder_id)) return null;
  const started=Date.parse(request.patient_acknowledged_arrival_at);
  const transport=Number.isFinite(started)&&started<=now;
  const atPickup=request.status==='arrived'&&!transport;
  const tracking=getRequestTracking(request,now);
  const route=(context.routes||[]).find(route=>route.id===(transport?'route-hosp-':'route-amb-')+id&&route.state==='active'&&route.routable);
  const metric=route&&context.byId?.[route.id];
  const eligible=context.provider==='google' && !atPickup && metric && metric.scope===route.scope
    && validNumber(metric.calculatedAt) && metric.calculatedAt<=now && now-metric.calculatedAt<=120000
    && metric.destination?.[0]===route.positions[1][0] && metric.destination?.[1]===route.positions[1][1]
    && (tracking.state==='live'||context.demo) && !(route.accuracy>50);
  const sameOrigin=eligible && pointMatches(metric.origin,route.positions[0]);
  // Proximity is not map matching. Only continue a recent provider countdown
  // near its path with a precise fix. Never calculate distance from motion.
  const continuing=eligible && !sameOrigin && tracking.state==='live'
    && now-metric.calculatedAt<=30000 && validNumber(route.accuracy) && route.accuracy<=25
    && pointMatches([tracking.point.lat,tracking.point.lng],route.positions[0])
    && nearRoad(tracking.point,metric.path,10);
  const closeToOrigin=sameOrigin && (!metric.path || context.demo ||
    (tracking.point && pointMatches([tracking.point.lat,tracking.point.lng],route.positions[0])
      && (nearRoad(tracking.point,metric.path,10) ||
          (tracking.point.lat===metric.origin[0] && tracking.point.lng===metric.origin[1]))));
  const reliable=closeToOrigin || continuing;
  // App mapTracking.timeline: a provider result anchors its own countdown.
  // Never extrapolate traveled distance from time, or turn an expired ETA into an arrival.
  const planned=Boolean(context.demo&&tracking.state!=='live'&&reliable);
  const age=eligible?now-metric.calculatedAt:0;
  const initialDuration=reliable&&validNumber(metric.durationMillis)?metric.durationMillis:null;
  const duration=initialDuration!==null&&(planned||initialDuration>age)?(planned?initialDuration:Math.max(0,initialDuration-age)):null;
  // This is the provider snapshot, explicitly dated in the caption. A moving
  // fix can retain the snapshot during a solve, never a computed remainder.
  const snapshot=eligible && (sameOrigin || (tracking.state==='live' && age<=42000
    && nearRoad(tracking.point,metric.path,25)));
  const distance=snapshot&&validNumber(metric.distanceMeters)?metric.distanceMeters:null;
  // Actual transport elapsed begins with patient-confirmed pickup, not request creation.
  const destination=context.hospitals?.find(hospital=>hospital.id===request.hospital_id)?.name||request.hospital_name;
  return {leg:atPickup?'At pickup':transport?(destination?'To '+destination:'To facility'):'To patient',tracking,
    calculatedSecondsAgo:eligible?Math.floor(age/1000):null,
    estimate:duration!==null||distance!==null,
    arrival:duration!==null?(planned?now+duration:metric.calculatedAt+initialDuration):null,
    duration,distance,elapsed:transport?now-started:null,
    demoEstimate:planned,atPickup};
}

const minutes=ms=>Math.ceil(ms/60000);
// App mapMetricPresentation: meters below 1km, one decimal below 10km.
const elapsedLabel=ms=>{const m=Math.floor(ms/60000);return m>=60?Math.floor(m/60)+'h '+m%60+'m':m+'m';};
export function MapRideMetrics({request, island=false, compactDriverFallback=false}){
  const context=useContext(RideContext);
  const [,setNow]=useState(Date.now);
  const current=context?.request&&idFor(context.request)===idFor(request)?context.request:request;
  const active=current?.service_type==='ambulance'&&activeStatuses.has(current.status);
  useEffect(()=>{
    if(!active)return undefined;
    const refresh=()=>setNow(Date.now());
    const timer=setInterval(refresh,1000);
    document.addEventListener('visibilitychange',refresh);
    window.addEventListener('focus',refresh);
    return ()=>{
      clearInterval(timer);
      document.removeEventListener('visibilitychange',refresh);
      window.removeEventListener('focus',refresh);
    };
  },[active]);
  // Read the clock on every render, including a fix between timer ticks.
  const now=Date.now();
  const facts=getRideMetrics(current,context||{},now);
  if(!facts||context?.provider==='private')return null;
  const [distance,unit]=distanceParts(facts.distance);
  const values=[
    ['ETA',facts.duration===null?(island?'—':'-'):minutes(facts.duration),facts.duration===null?'':'min'],
    ['Distance',facts.distance===null?(island?'—':'-'):distance,facts.distance===null?'':unit],
    ['Elapsed',facts.elapsed===null?(island?'—':'-'):elapsedLabel(facts.elapsed),''],
  ].filter(([,value])=>value!=='-');
  const hasEstimate=facts.estimate;
  const signal=facts.tracking;
  const tone=signal.state==='live'?'en-route':['delayed','lost'].includes(signal.state)?'delayed':'idle';
  const received=Date.parse(current?.responder_location_received_at);
  const lastUpdate=Number.isFinite(received)&&received<=now?new Date(received).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):null;

  const driverIsland=island&&compactDriverFallback;
  // Hold the same columns through movement, provider latency and signal loss.
  // Preserve the compact no-road fallback for keyless and non-routing views.
  const activeLeg=driverIsland && context?.provider==='google' && !facts.atPickup;
  const shownValues=activeLeg ? values.slice(0,facts.elapsed===null ? 2 : 3)
    : driverIsland ? values.filter(([,value])=>value!=='—') : values;
  const compact=driverIsland&&!shownValues.length;
  return <section className={island?"map-ride-metrics map-ride-island map-tracking-surface map-trip-readout":"map-ride-metrics map-tracking-surface"} data-map-ride-island={island?true:undefined} data-map-ride-metrics data-map-active-ride-readout data-trip-tone={island?tone:undefined} data-map-driver-compact-tracking={compact?true:undefined} aria-label="Active ride tracking">
    <div className="map-ride-heading">
      <strong className="map-ride-identity">{island&&<SpatialRecordGlyph kind="ambulance" icon={Ambulance} size={22}/>}<span title={facts.leg}>{facts.leg}</span></strong>
      <span data-ride-signal={signal.state}><i aria-hidden="true"/>{signal.label}</span>
    </div>
    <TrackingValues values={shownValues}/>
    <div className="map-ride-caption">
      <span data-ride-status-only={!hasEstimate?true:undefined}>{hasEstimate?(facts.demoEstimate?'Demo road estimate':`Route estimate · calculated ${facts.calculatedSecondsAgo}s ago`):'Road estimate unavailable'}</span>
      {!driverIsland&&!hasEstimate&&!facts.atPickup&&facts.tracking.state==='live'&&<span>Awaiting route</span>}
      {lastUpdate&&facts.tracking.state!=='live'&&<span>Last update {lastUpdate}</span>}
    </div>
  </section>;
}

function TrackingValues({values,label}){
  if(!values.length)return null;
  return <div className="map-ride-values" style={{gridTemplateColumns:`repeat(${values.length}, minmax(0,1fr))`}} aria-label={label}>
    {values.map(([label,value,unit],index)=><div key={label} data-ride-metric={label.toLowerCase()} data-primary-metric={index===0?true:undefined}><span>{label}</span><strong>{value}{unit&&<small> {unit}</small>}</strong></div>)}
  </div>;
}

function SimulatedRideIsland({replay}){
  const {frame,playing}=replay;
  const [distance,unit]=distanceParts(frame?.distanceRemaining??null);
  const tone=frame?.arrived?'arrived':frame?.delayed?'delayed':playing?'en-route':'idle';
  const status=frame?frame.signal:'Ready to play';
  const button=playing?'Pause simulation':frame?.arrived?'Replay simulation':frame?'Resume simulation':'Play simulation';
  const values=[
    ['ETA',frame?.minutesRemaining??'—',frame?.minutesRemaining==null?null:'min'],
    ['Distance',frame?.distanceRemaining==null?'—':distance,frame?.distanceRemaining==null?null:unit],
    ['Elapsed',frame?.elapsedMinutes??0,'min'],
  ];
  return <section className="map-ride-metrics map-ride-island map-tracking-surface map-demo-tracker" data-map-ride-island data-simulated-ride aria-label="Simulated ride tracking">
    <div className="map-demo-readout map-trip-readout map-matched-chrome" data-trip-tone={tone}>
    <div className="map-ride-heading">
      <span data-ride-signal={frame?.delayed?'delayed':undefined} role="status"><i aria-hidden="true"/>{status}</span>
    </div>
    <TrackingValues values={values} label="Simulated telemetry"/>
    </div>
    <div className="map-ride-caption map-tracking-replay-footer map-demo-controls" role="group" aria-label="Demo playback">
      <div className="map-tracking-replay-controls">
        <button type="button" className="surface-control rounded-pill map-matched-chrome" onClick={replay.toggle} aria-label={button} title={button}>
          {playing?<Pause size={17} aria-hidden="true"/>:<Play size={17} aria-hidden="true"/>}
        </button>
        {frame&&<button type="button" className="surface-control rounded-pill map-matched-chrome" onClick={replay.reset} aria-label="Reset simulation" title="Reset simulation"><RotateCcw size={17} aria-hidden="true"/></button>}
      </div>
      <span data-replay-follow-slot/>
    </div>
  </section>;
}

// A single route-owned readout, independent of the selected sheet detent.
export function MapRideMetricsIsland({compactDriverFallback=false}={}){
  const context=useContext(RideContext);
  if(context?.replay)return <SimulatedRideIsland replay={context.replay}/>;
  return context?.request?<MapRideMetrics request={context.request} island compactDriverFallback={compactDriverFallback}/>:null;
}
