import React, {createContext, useCallback, useContext, useEffect, useMemo, useState} from 'react';
import {getRequestTracking} from './mapViewModel';

const RideContext=createContext(null);
const ReporterContext=createContext(null);
const idFor=request=>request?.id||request?.request_id;
const pointMatches=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&Math.hypot(a[0]-b[0],a[1]-b[1])<0.00035;
const validNumber=value=>typeof value==='number'&&Number.isFinite(value)&&value>=0;
const activeStatuses=new Set(['accepted','in_progress','arrived']);

export function MapRideMetricsProvider({children, routes, request, provider, demo=false}){
  const [byId,setById]=useState({});
  const report=useCallback((id,value)=>setById(previous=>{
    if(!value){if(!previous[id])return previous;const next={...previous};delete next[id];return next;}
    return {...previous,[id]:value};
  }),[]);
  const context=useMemo(()=>({byId,routes,request,provider,demo}),[byId,routes,request,provider,demo]);
  return <ReporterContext.Provider value={report}><RideContext.Provider value={context}>{children}</RideContext.Provider></ReporterContext.Provider>;
}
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
  const reliable=context.provider==='google'&&!atPickup&&metric&&validNumber(metric.calculatedAt)&&metric.calculatedAt<=now&&now-metric.calculatedAt<=120000&&pointMatches(metric.origin,route.positions[0])&&pointMatches(metric.destination,route.positions[1])&&(tracking.state==='live'||context.demo);
  // App mapTracking.timeline: a provider result anchors its own countdown.
  // Never extrapolate traveled distance from time, or turn an expired ETA into an arrival.
  const planned=Boolean(context.demo&&tracking.state!=='live'&&reliable);
  const age=reliable?now-metric.calculatedAt:0;
  const initialDuration=reliable&&validNumber(metric.durationMillis)?metric.durationMillis:null;
  const duration=initialDuration!==null&&(planned||initialDuration>age)?(planned?initialDuration:Math.max(0,initialDuration-age)):null;
  const distance=reliable&&validNumber(metric.distanceMeters)?metric.distanceMeters:null;
  // Actual transport elapsed begins with patient-confirmed pickup, not request creation.
  return {leg:atPickup?'At pickup':transport?'To facility':'To pickup',tracking,
    estimate:duration!==null||distance!==null,
    arrival:duration!==null?(planned?now+duration:metric.calculatedAt+initialDuration):null,
    duration,distance,elapsed:transport?now-started:null,
    demoEstimate:planned};
}

const minutes=ms=>Math.ceil(ms/60000);
// App mapMetricPresentation: meters below 1km, one decimal below 10km.
const distanceParts=meters=>meters===null?['—','']:meters<1000?[Math.round(meters),'m']:[(meters/1000).toFixed(meters<10000?1:0),'km'];
const elapsedLabel=ms=>{const m=Math.floor(ms/60000);return m>=60?Math.floor(m/60)+'h '+m%60+'m':m+'m';};
export function MapRideMetrics({request, island=false}){
  const context=useContext(RideContext);
  const [now,setNow]=useState(Date.now);
  const current=context?.request&&idFor(context.request)===idFor(request)?context.request:request;
  const active=current?.service_type==='ambulance'&&activeStatuses.has(current.status);
  useEffect(()=>{if(!active)return;const timer=setInterval(()=>setNow(Date.now()),1000);return()=>clearInterval(timer);},[active]);
  const facts=getRideMetrics(current,context||{},now);
  if(!facts||context?.provider==='private')return null;
  const [distance,unit]=distanceParts(facts.distance);
  const values=[
    ['Arrival',facts.arrival===null?'—':new Date(facts.arrival).toLocaleTimeString([], {hour:'2-digit',minute:'2-digit',hourCycle:'h23'})],
    ['Remaining',facts.duration===null?'—':minutes(facts.duration),facts.duration===null?'':'min'],
    ['Distance',distance,unit],
  ];
  return <section className={island?"map-ride-metrics map-ride-island":"map-ride-metrics"} data-map-ride-island={island?true:undefined} data-map-ride-metrics aria-label="Active ride tracking">
    <div className="map-ride-heading"><strong>{facts.leg}</strong><span data-ride-signal={facts.tracking.state}><i aria-hidden="true"/>{facts.tracking.label}</span></div>
    <div className="map-ride-values">{values.map(([label,value,unit])=><div key={label}><strong>{value}{unit&&<small> {unit}</small>}</strong><span>{label}</span></div>)}</div>
    <div className="map-ride-caption"><span>{facts.estimate?(facts.demoEstimate?'Demo road estimate':'Route estimate'):'Road estimate unavailable'}</span>{facts.elapsed!==null&&<span>Elapsed <strong>{elapsedLabel(facts.elapsed)}</strong></span>}</div>
  </section>;
}

// A single route-owned readout, independent of the selected sheet detent.
export function MapRideMetricsIsland(){
  const context=useContext(RideContext);
  return context?.request?<MapRideMetrics request={context.request} island/>:null;
}
